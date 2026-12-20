"use client";

import { useCallback, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteSchoolAdmin, getManagedSchools, issueSchoolAdminTemporaryPassword, getPasskeyOptions, getSchoolAdmins, listAllAccounts, verifyPasskey, issueSchoolAdmin, reissueSchoolAdminCode, resumeSchoolAdmin, suspendSchoolAdmin,
} from "@/lib/api/endpoints";
import { uniqueBy } from "@/lib/api/uniqueBy";
import { ApiError } from "@/lib/api/http";
import { authenticate, describeWebAuthnError, passkeySupported } from "@/lib/api/webauthn";
import { describeError, type DescribedError } from "@/lib/api/errors";
import type { AccountState, AccountContact } from "@/lib/api/types";
import { queryKeys } from "@/lib/query/keys";

const NO_SCHOOLS: never[] = [];
const NO_ACCOUNTS: never[] = [];

/** 발급 직후 한 번만 보이는 활성화 코드. 이 훅의 메모리에만 두고 닫으면 사라진다(storage·로그 금지). */
export type IssuedAdmin = { login_id: string; name: string; activation_code: string; expires_in: number; school: string; /** "password"면 activation_code는 임시 비밀번호다. */ kind?: "password" };

/**
 * 교육청 담당의 학교 관리자 계정 화면 상태. 관할 학교를 불러온 뒤, 고른 학교의 학교 관리자 계정을 보여 준다.
 * 변경(발급·정지·재개·코드 재발급)이 끝나면 계정 목록을 조용히 다시 불러온다.
 */
export function usePlatformAdmins() {
  const client = useQueryClient();
  const [schoolId, setSchoolId] = useState<string | null>(null);
  const [filter, setFilter] = useState<{ state: AccountState | ""; q: string }>({ state: "", q: "" });
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<DescribedError | null>(null);
  const [issued, setIssued] = useState<IssuedAdmin | null>(null);
  /** 방금 FRESH_MFA_REQUIRED로 멈춘 작업. 패스키로 다시 확인하면 이 작업을 그대로 다시 실행한다. */
  const [pending, setPending] = useState<(() => Promise<unknown>) | null>(null);

  const schoolsQuery = useQuery({
    queryKey: queryKeys.managedSchools,
    queryFn: ({ signal }) => getManagedSchools(signal),
    select: (r) => uniqueBy(r.schools, (s) => s.school_id),
  });
  const schools = schoolsQuery.data ?? NO_SCHOOLS;

  // 학교를 바꾸면 새로 읽고, 같은 학교에서 필터만 바꿀 때는 받는 동안 이전 목록을 둔다.
  const accountsQuery = useQuery({
    queryKey: queryKeys.schoolAdmins(schoolId, filter),
    enabled: schoolId !== null,
    queryFn: async ({ signal }) => {
      const all = await listAllAccounts((after) => getSchoolAdmins(schoolId!, { after, limit: 100, state: filter.state || null, q: filter.q || null }, signal));
      return { truncated: all.truncated, accounts: uniqueBy(all.accounts, (a) => a.user_id) };
    },
    placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[1] === schoolId ? previous : undefined),
  });
  const accounts = accountsQuery.data?.accounts ?? NO_ACCOUNTS;
  const accountsError = useMemo(() => (accountsQuery.error ? describeError(accountsQuery.error) : null), [accountsQuery.error]);
  const loadError = useMemo(() => (schoolsQuery.error ? describeError(schoolsQuery.error) : null), [schoolsQuery.error]);
  const error = actionError ?? accountsError;

  const loadAccounts = useCallback(() => client.invalidateQueries({ queryKey: queryKeys.schoolAdminsOf(schoolId) }), [client, schoolId]);

  const selectSchool = useCallback((id: string | null) => {
    setPending(null);
    setFilter({ state: "", q: "" });
    setSchoolId(id);
    setActionError(null);
    setIssued(null);
  }, []);

  const mutate = useCallback(
    async (action: () => Promise<unknown>): Promise<boolean> => {
      if (busy || !schoolId) return false;
      setBusy(true);
      setActionError(null);
      try {
        await action();
        await loadAccounts();
        return true;
      } catch (e) {
        // 중요한 작업은 최근 패스키 재인증을 요구한다. 사용자가 확인하면 같은 작업을 다시 한다.
        if (e instanceof ApiError && e.code === "FRESH_MFA_REQUIRED") setPending(() => action);
        setActionError(describeError(e));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [busy, schoolId, loadAccounts],
  );

  const schoolName = schools.find((s) => s.school_id === schoolId)?.name ?? "";

  return {
    schoolsQuery,
    schools,
    schoolId,
    accounts,
    accountsLoading: schoolId !== null && accountsQuery.isFetching,
    loadError,
    busy,
    error,
    issued,
    filter,
    truncated: accountsQuery.data?.truncated ?? false,
    setFilter,
    selectSchool,
    clearError: useCallback(() => setActionError(null), []),
    dismissIssued: useCallback(() => setIssued(null), []),
    /** 재인증이 필요해 멈춘 작업이 있는지 */
    needsReauth: pending !== null,
    /** 패스키로 다시 확인(로그인과 같은 절차)한 뒤 멈췄던 작업을 이어서 한다. */
    confirmReauth: async () => {
      if (!pending || busy) return;
      if (!passkeySupported()) {
        setActionError({ title: "이 브라우저에서는 패스키를 쓸 수 없어요", message: "주소가 http://localhost:3000인지 확인해 주세요." });
        return;
      }
      setBusy(true);
      setActionError(null);
      try {
        await verifyPasskey(await authenticate(await getPasskeyOptions()));
      } catch (e) {
        setActionError(describeWebAuthnError(e) ?? describeError(e));
        setBusy(false);
        return;
      }
      setBusy(false);
      const retry = pending;
      setPending(null);
      await mutate(retry);
    },
    issue: (input: AccountContact) =>
      mutate(async () => {
        const r = await issueSchoolAdmin(schoolId!, input);
        setIssued({ login_id: r.login_id, name: input.name, activation_code: r.activation_code, expires_in: r.expires_in, school: schoolName });
      }),
    suspend: (userId: string) => mutate(() => suspendSchoolAdmin(schoolId!, userId)),
    resume: (userId: string) => mutate(() => resumeSchoolAdmin(schoolId!, userId)),
    /** 삭제. 패스키 재확인이 필요해 멈추면 "reauth"(화면의 확인 안내가 보이도록 모달을 닫는다). */
    remove: async (userId: string): Promise<"ok" | "reauth" | "error"> => {
      let reauth = false;
      const ok = await mutate(async () => {
        try {
          await deleteSchoolAdmin(schoolId!, userId);
        } catch (e) {
          if (e instanceof ApiError && e.code === "FRESH_MFA_REQUIRED") reauth = true;
          throw e;
        }
      });
      return ok ? "ok" : reauth ? "reauth" : "error";
    },
    /** 활성 학교 관리자에게 임시 비밀번호를 발급한다. 값은 이 응답에서만 보이고 로그·저장소에 남기지 않는다. */
    resetPassword: (a: { user_id: string; login_id: string; name: string | null }) =>
      mutate(async () => {
        const r = await issueSchoolAdminTemporaryPassword(schoolId!, a.user_id);
        setIssued({ login_id: a.login_id, name: a.name ?? "", activation_code: r.temporary_password, expires_in: r.expires_in, school: schoolName, kind: "password" });
      }),
    reissueCode: (userId: string, login_id: string, name: string) =>
      mutate(async () => {
        const r = await reissueSchoolAdminCode(schoolId!, userId);
        setIssued({ login_id, name, activation_code: r.activation_code, expires_in: r.expires_in, school: schoolName });
      }),
  };
}
