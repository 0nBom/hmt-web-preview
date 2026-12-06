"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  getAccounts, getDuties, getOverview, getStaffAccess, getStaffPermissions, getStaffRoles, listAllAccounts,
  provisionStaff, reissueActivationCode, resetStaffDevice, resumeAccount, saveStaffAccess, suspendAccount,
} from "@/lib/api/endpoints";
import { uniqueBy } from "@/lib/api/uniqueBy";
import type {
  AccountIssueRequest, AccountState, Duty, StaffAccess, StaffPermission, StaffPermissionOverride, StaffRole,
} from "@/lib/api/types";
import { describeError, type DescribedError } from "@/lib/school/errors";
import type { IssuedStaff, SchoolContext, StaffAccount } from "@/lib/school/types";

type Status = "loading" | "ready" | "error";

/** 계정 목록 조건: 상태(빈 문자열이면 전체)와 아이디 검색어 */
export type AccountFilter = { state: AccountState | ""; q: string };

/** 선택한 역할의 id와, 화면에서 본 버전(그 사이 역할이 바뀌면 서버가 거부한다) */
export const accessOf = (roles: StaffRole[], roleIds: string[]) => ({
  role_ids: roleIds,
  role_versions: Object.fromEntries(roles.filter((r) => roleIds.includes(r.id)).map((r) => [r.id, r.version])),
});

/**
 * 교직원 계정 화면 공통 상태. 학교·계정·업무·역할·권한 목록을 모두 서버(API)에서 가져온다.
 * 발급 직후의 활성화 코드는 메모리(issued)에만 두고 닫으면 사라진다(storage·로그 금지).
 */
export function useSchoolIam() {
  const [status, setStatus] = useState<Status>("loading");
  const [context, setContext] = useState<SchoolContext | null>(null);
  const [accounts, setAccounts] = useState<StaffAccount[]>([]);
  const [duties, setDuties] = useState<Duty[]>([]);
  const [roles, setRoles] = useState<StaffRole[]>([]);
  const [permissions, setPermissions] = useState<StaffPermission[]>([]);
  const [loadError, setLoadError] = useState<DescribedError | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DescribedError | null>(null);
  const [issued, setIssued] = useState<IssuedStaff | null>(null);
  const [deviceReset, setDeviceReset] = useState<{ login_id: string; name: string } | null>(null);
  const [filter, setFilterState] = useState<AccountFilter>({ state: "", q: "" });
  const [truncated, setTruncated] = useState(false);
  const filterRef = useRef(filter);
  const seq = useRef(0);

  const load = useCallback(async (showLoading: boolean) => {
    const id = ++seq.current;
    if (showLoading) {
      setStatus("loading");
      setLoadError(null);
    }
    try {
      const f = filterRef.current;
      const [overview, all, duty, roleList, catalog] = await Promise.all([
        getOverview(),
        listAllAccounts((after) => getAccounts({ after, limit: 100, state: f.state || null, q: f.q || null })),
        getDuties(),
        getStaffRoles(),
        // 권한 이름은 보여 주기용이라, 못 받아도 화면은 열어 둔다.
        getStaffPermissions().catch(() => null),
      ]);
      if (id !== seq.current) return;
      setContext({ school: overview.school, admin_login_id: overview.login_id });
      setTruncated(all.truncated);
      setAccounts(uniqueBy(all.accounts, (a) => a.user_id));
      setDuties(uniqueBy(duty.duties, (d) => d.code));
      setRoles(uniqueBy(roleList.roles, (r) => r.id));
      setPermissions(catalog?.permissions ?? []);
      setStatus("ready");
    } catch (e) {
      if (id !== seq.current) return;
      if (showLoading) {
        setStatus("error");
        setLoadError(describeError(e));
      }
    }
  }, []);

  useEffect(() => {
    // 마운트 직후 한 번 불러온다.
    const t = setTimeout(() => load(true), 0);
    return () => {
      clearTimeout(t);
      seq.current += 1;
    };
  }, [load]);

  /** 변경을 한 번에 하나씩 실행한다. 성공하면 서버 목록을 다시 받는다. */
  const mutate = useCallback(
    async (action: () => Promise<unknown>): Promise<boolean> => {
      if (busy) return false;
      setBusy(true);
      setError(null);
      try {
        await action();
        await load(false);
        return true;
      } catch (e) {
        setError(describeError(e));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [busy, load],
  );

  /** 모양이 바뀌지 않아야 역할 창이 다시 그려질 때마다 서버를 부르지 않는다. */
  const loadAccess = useCallback((userId: string): Promise<StaffAccess> => getStaffAccess(userId), []);

  return {
    status,
    context,
    /** 비활성 역할까지 모두(계정이 가진 역할 이름을 찾을 때). */
    allRoles: roles,
    /** 사용 중인 역할만. 계정에 지정할 때 고르는 목록이다. */
    roles: roles.filter((r) => r.active),
    permissions,
    staff: accounts,
    duties,
    loadError,
    busy,
    error,
    issued,
    reload: () => load(true),
    /** 계정 목록만 조용히 다시 받는다(일괄 발급이 끝난 뒤). */
    refresh: () => load(false),
    filter,
    truncated,
    /** 조건을 바꾸면 서버에서 그 조건으로 다시 받아 온다. */
    setFilter: (next: AccountFilter) => {
      filterRef.current = next;
      setFilterState(next);
      // 입력 중인 발급 폼이 사라지지 않게 화면 전체를 로딩으로 바꾸지 않고 조용히 다시 받는다.
      void load(false);
    },
    clearError: useCallback(() => setError(null), []),
    dismissIssued: useCallback(() => setIssued(null), []),
    /** 한 명 발급: 명단 없이 이름·연락처·이메일과 역할로 계정을 만든다. */
    issueStaff: (input: AccountIssueRequest & { role_ids: string[] }) =>
      mutate(async () => {
        const { role_ids, ...account } = input;
        const r = await provisionStaff({ account, access: accessOf(roles, role_ids) });
        setIssued({ login_id: r.login_id, name: input.name, activation_code: r.activation_code, expires_in: r.expires_in });
      }),
    suspend: (userId: string) => mutate(() => suspendAccount(userId)),
    /** 휴대폰을 바꾼 교사의 기기를 해제한다. 성공하면 안내용으로 계정을 기억한다. */
    resetDevice: (a: { user_id: string; login_id: string; name: string | null }) =>
      mutate(async () => {
        await resetStaffDevice(a.user_id);
        setDeviceReset({ login_id: a.login_id, name: a.name ?? "" });
      }),
    deviceReset,
    dismissDeviceReset: useCallback(() => setDeviceReset(null), []),
    resume: (userId: string) => mutate(() => resumeAccount(userId)),
    reissueCode: (a: { user_id: string; login_id: string; name: string | null }) =>
      mutate(async () => {
        const r = await reissueActivationCode(a.user_id);
        setIssued({ login_id: a.login_id, name: a.name ?? "", activation_code: r.activation_code, expires_in: r.expires_in });
      }),
    /** 계정의 현재 역할·개별 권한을 불러온다(역할 변경 창을 열 때). */
    loadAccess,
    /** 역할과 개별 권한(overrides)을 함께 저장한다. */
    saveAccess: (access: StaffAccess, roleIds: string[], overrides: StaffPermissionOverride[]) =>
      mutate(() => saveStaffAccess(access.user_id, { ...accessOf(roles, roleIds), overrides, version: access.version })),
  };
}
