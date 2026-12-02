"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  getAccounts, getDuties, getOverview, issueAccount, listAllAccounts, reissueActivationCode, resumeAccount, suspendAccount,
} from "@/lib/api/endpoints";
import { uniqueBy } from "@/lib/api/uniqueBy";
import type { AccountIssueRequest, AccountState, Duty } from "@/lib/api/types";
import { describeError, type DescribedError } from "@/lib/school/errors";
import * as roleStore from "@/lib/school/roleStore";
import type { IssuedStaff, Role, RoleInput, SchoolContext, StaffAccount } from "@/lib/school/types";

type Status = "loading" | "ready" | "error";

/**
 * 교직원 계정·역할 화면 공통 상태. 계정·학교는 클라우드 API(overview·accounts·duties)에서, 역할과 역할 지정은
 * 명세에 없어서 브라우저 메모리(roleStore)에서 가져온다.
 * 변경은 성공하면 true를 돌려주고, 목록은 서버 값으로 다시 맞춘다.
 * 발급 직후의 활성화 코드는 메모리(issued)에만 두고 닫으면 사라진다(storage·로그 금지).
 */
/** 계정 목록 조건: 상태(빈 문자열이면 전체)와 아이디 검색어 */
export type AccountFilter = { state: AccountState | ""; q: string };

export function useSchoolIam() {
  const [status, setStatus] = useState<Status>("loading");
  const [context, setContext] = useState<SchoolContext | null>(null);
  const [accounts, setAccounts] = useState<Omit<StaffAccount, "role_ids">[]>([]);
  const [duties, setDuties] = useState<Duty[]>([]);
  const [loadError, setLoadError] = useState<DescribedError | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DescribedError | null>(null);
  const [issued, setIssued] = useState<IssuedStaff | null>(null);
  // 역할 목록·지정은 메모리 저장소가 바뀔 때마다 이 숫자를 올려 다시 읽는다.
  const [rolesVersion, setRolesVersion] = useState(0);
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
      const [overview, all, duty] = await Promise.all([
        getOverview(),
        listAllAccounts((after) => getAccounts({ after, limit: 100, state: f.state || null, q: f.q || null })),
        getDuties(),
      ]);
      if (id !== seq.current) return;
      setContext({ school: overview.school, admin_login_id: overview.login_id });
      setTruncated(all.truncated);
      setAccounts(uniqueBy(all.accounts, (a) => a.user_id).map((a) => ({ ...a })));
      setDuties(uniqueBy(duty.duties, (d) => d.code));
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

  const loginIds = accounts.map((a) => a.login_id);
  // rolesVersion은 roleStore가 바뀐 뒤 다시 읽게 하는 신호다.
  const roles: Role[] = (void rolesVersion, roleStore.listRoles(loginIds));
  const staff: StaffAccount[] = accounts.map((a) => ({ ...a, role_ids: roleStore.rolesOf(a.login_id) }));

  /** 변경을 한 번에 하나씩 실행한다. `reload`가 true면 서버 목록도 다시 불러온다. */
  const mutate = useCallback(
    async (action: () => Promise<unknown> | unknown, reload = true): Promise<boolean> => {
      if (busy) return false;
      setBusy(true);
      setError(null);
      try {
        await action();
        setRolesVersion((v) => v + 1);
        if (reload) await load(false);
        return true;
      } catch (e) {
        setError(describeError(e));
        setRolesVersion((v) => v + 1);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [busy, load],
  );

  const roleMutation = async (make: () => Role): Promise<Role | null> => {
    const made: { role: Role | null } = { role: null };
    const ok = await mutate(() => {
      made.role = make();
    }, false);
    return ok ? made.role : null;
  };

  return {
    status,
    context,
    roles,
    staff,
    duties,
    loadError,
    busy,
    error,
    issued,
    reload: () => load(true),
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
    /** 만든 역할을 돌려준다(실패하면 null). 화면이 새 역할을 바로 선택할 때 쓴다. */
    createRole: (input: RoleInput) => roleMutation(() => roleStore.createRole(input, loginIds)),
    addTemplateRole: (key: string) => roleMutation(() => roleStore.addTemplateRole(key, loginIds)),
    updateRole: (id: string, input: RoleInput) => mutate(() => roleStore.updateRole(id, input, loginIds), false),
    deleteRole: (id: string) => mutate(() => roleStore.deleteRole(id, loginIds), false),
    setStaffRoles: (loginId: string, roleIds: string[]) => mutate(() => roleStore.assignRoles(loginId, roleIds), false),
    /** 서버가 계정을 만들고, 지정한 역할은 화면 전용으로 이 브라우저에 기억한다. */
    issueStaff: (input: AccountIssueRequest & { role_ids: string[] }) =>
      mutate(async () => {
        const { role_ids, ...request } = input;
        const r = await issueAccount(request);
        roleStore.assignRoles(r.login_id, role_ids);
        setIssued({ login_id: r.login_id, name: input.name, activation_code: r.activation_code, expires_in: r.expires_in });
      }),
    suspend: (userId: string) => mutate(() => suspendAccount(userId)),
    resume: (userId: string) => mutate(() => resumeAccount(userId)),
    reissueCode: (a: { user_id: string; login_id: string; name: string | null }) =>
      mutate(async () => {
        const r = await reissueActivationCode(a.user_id);
        setIssued({ login_id: a.login_id, name: a.name ?? "", activation_code: r.activation_code, expires_in: r.expires_in });
      }),
  };
}
