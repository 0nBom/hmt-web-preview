"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  deleteSchoolAdmin, getManagedSchools, getPasskeyOptions, getSchoolAdmins, listAllAccounts, verifyPasskey, issueSchoolAdmin, reissueSchoolAdminCode, resumeSchoolAdmin, suspendSchoolAdmin,
} from "@/lib/api/endpoints";
import { uniqueBy } from "@/lib/api/uniqueBy";
import { ApiError } from "@/lib/api/http";
import { authenticate, describeWebAuthnError, passkeySupported } from "@/lib/api/webauthn";
import { describeError, type DescribedError } from "@/lib/api/errors";
import type { AccountState, AccountContact, DashboardAccount, School } from "@/lib/api/types";

type Status = "loading" | "ready" | "error";

/** 발급 직후 한 번만 보이는 활성화 코드. 이 훅의 메모리에만 두고 닫으면 사라진다(storage·로그 금지). */
export type IssuedAdmin = { login_id: string; name: string; activation_code: string; expires_in: number; school: string };

/**
 * 교육청 담당의 학교 관리자 계정 화면 상태. 관할 학교를 불러온 뒤, 고른 학교의 학교 관리자 계정을 보여 준다.
 * 변경(발급·정지·재개·코드 재발급)이 끝나면 계정 목록을 조용히 다시 불러온다.
 */
export function usePlatformAdmins() {
  const [status, setStatus] = useState<Status>("loading");
  const [schools, setSchools] = useState<School[]>([]);
  const [schoolId, setSchoolId] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<DashboardAccount[]>([]);
  const [accountsLoading, setAccountsLoading] = useState(false);
  const [loadError, setLoadError] = useState<DescribedError | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DescribedError | null>(null);
  const [issued, setIssued] = useState<IssuedAdmin | null>(null);
  /** 방금 FRESH_MFA_REQUIRED로 멈춘 작업. 패스키로 다시 확인하면 이 작업을 그대로 다시 실행한다. */
  const [pending, setPending] = useState<(() => Promise<unknown>) | null>(null);
  const seq = useRef(0);
  const accountSeq = useRef(0);
  const [filter, setFilterState] = useState<{ state: AccountState | ""; q: string }>({ state: "", q: "" });
  const [truncated, setTruncated] = useState(false);
  const filterRef = useRef(filter);

  const loadSchools = useCallback(async () => {
    const id = ++seq.current;
    setStatus("loading");
    setLoadError(null);
    try {
      const { schools: list } = await getManagedSchools();
      if (id !== seq.current) return;
      setSchools(uniqueBy(list, (s) => s.school_id));
      setStatus("ready");
    } catch (e) {
      if (id !== seq.current) return;
      setStatus("error");
      setLoadError(describeError(e));
    }
  }, []);

  const loadAccounts = useCallback(async (target: string | null) => {
    const id = ++accountSeq.current;
    if (!target) {
      setAccounts([]);
      setAccountsLoading(false);
      return;
    }
    setAccountsLoading(true);
    try {
      const f = filterRef.current;
      const all = await listAllAccounts((after) => getSchoolAdmins(target, { after, limit: 100, state: f.state || null, q: f.q || null }));
      if (id !== accountSeq.current) return;
      setTruncated(all.truncated);
      setAccounts(uniqueBy(all.accounts, (a) => a.user_id));
    } catch (e) {
      if (id !== accountSeq.current) return;
      setAccounts([]);
      setError(describeError(e));
    } finally {
      if (id === accountSeq.current) setAccountsLoading(false);
    }
  }, []);

  useEffect(() => {
    // 마운트 직후 한 번 불러온다.
    const t = setTimeout(loadSchools, 0);
    return () => {
      clearTimeout(t);
      seq.current += 1;
      accountSeq.current += 1;
    };
  }, [loadSchools]);

  const selectSchool = useCallback(
    (id: string | null) => {
      setPending(null);
      filterRef.current = { state: "", q: "" };
      setFilterState({ state: "", q: "" });
      setSchoolId(id);
      setError(null);
      setIssued(null);
      void loadAccounts(id);
    },
    [loadAccounts],
  );

  const mutate = useCallback(
    async (action: () => Promise<unknown>): Promise<boolean> => {
      if (busy || !schoolId) return false;
      setBusy(true);
      setError(null);
      try {
        await action();
        await loadAccounts(schoolId);
        return true;
      } catch (e) {
        // 중요한 작업은 최근 패스키 재인증을 요구한다. 사용자가 확인하면 같은 작업을 다시 한다.
        if (e instanceof ApiError && e.code === "FRESH_MFA_REQUIRED") setPending(() => action);
        setError(describeError(e));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [busy, schoolId, loadAccounts],
  );

  const schoolName = schools.find((s) => s.school_id === schoolId)?.name ?? "";

  return {
    status,
    schools,
    schoolId,
    accounts,
    accountsLoading,
    loadError,
    busy,
    error,
    issued,
    reload: loadSchools,
    filter,
    truncated,
    setFilter: (next: { state: AccountState | ""; q: string }) => {
      filterRef.current = next;
      setFilterState(next);
      void loadAccounts(schoolId);
    },
    selectSchool,
    clearError: useCallback(() => setError(null), []),
    dismissIssued: useCallback(() => setIssued(null), []),
    /** 재인증이 필요해 멈춘 작업이 있는지 */
    needsReauth: pending !== null,
    /** 패스키로 다시 확인(로그인과 같은 절차)한 뒤 멈췄던 작업을 이어서 한다. */
    confirmReauth: async () => {
      if (!pending || busy) return;
      if (!passkeySupported()) {
        setError({ title: "이 브라우저에서는 패스키를 쓸 수 없어요", message: "주소가 http://localhost:3000인지 확인해 주세요." });
        return;
      }
      setBusy(true);
      setError(null);
      try {
        await verifyPasskey(await authenticate(await getPasskeyOptions()));
      } catch (e) {
        setError(describeWebAuthnError(e) ?? describeError(e));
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
    reissueCode: (userId: string, login_id: string, name: string) =>
      mutate(async () => {
        const r = await reissueSchoolAdminCode(schoolId!, userId);
        setIssued({ login_id, name, activation_code: r.activation_code, expires_in: r.expires_in, school: schoolName });
      }),
  };
}
