"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as api from "@/lib/school/client";
import { describeError, type DescribedError } from "@/lib/school/errors";
import type { IssuedStaff, Role, RoleInput, SchoolContext, StaffAccount } from "@/lib/school/types";

type Status = "loading" | "ready" | "error";

/**
 * 교직원 계정·역할 화면 공통 상태. 역할과 교직원은 학교 단위라서 한 번에 불러온다.
 * 변경(저장·삭제·발급)은 성공하면 true를 돌려주고, 목록은 서버 값으로 다시 맞춘다.
 * 발급 직후의 활성화 코드는 메모리(issued)에만 두고 닫으면 사라진다(storage·로그 금지).
 */
export function useSchoolIam() {
  const [status, setStatus] = useState<Status>("loading");
  const [context, setContext] = useState<SchoolContext | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [staff, setStaff] = useState<StaffAccount[]>([]);
  const [loadError, setLoadError] = useState<DescribedError | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DescribedError | null>(null);
  const [issued, setIssued] = useState<IssuedStaff | null>(null);
  const seq = useRef(0);

  const load = useCallback(async (showLoading: boolean) => {
    const id = ++seq.current;
    if (showLoading) {
      setStatus("loading");
      setLoadError(null);
    }
    try {
      const [ctx, r, s] = await Promise.all([api.getContext(), api.getRoles(), api.getStaff()]);
      if (id !== seq.current) return;
      setContext(ctx);
      setRoles(r);
      setStaff(s);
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

  /** 변경 요청을 한 번에 하나씩 실행하고, 실패해도 서버 상태로 다시 맞춘다. */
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
        await load(false);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [busy, load],
  );

  return {
    status,
    context,
    roles,
    staff,
    loadError,
    busy,
    error,
    issued,
    reload: () => load(true),
    clearError: useCallback(() => setError(null), []),
    dismissIssued: useCallback(() => setIssued(null), []),
    /** 만든 역할을 돌려준다(실패하면 null). 화면이 새 역할을 바로 선택할 때 쓴다. */
    createRole: async (input: RoleInput): Promise<Role | null> => {
      const made: { role: Role | null } = { role: null };
      const ok = await mutate(async () => {
        made.role = await api.createRole(input);
      });
      return ok ? made.role : null;
    },
    addTemplateRole: async (key: string): Promise<Role | null> => {
      const made: { role: Role | null } = { role: null };
      const ok = await mutate(async () => {
        made.role = await api.addTemplateRole(key);
      });
      return ok ? made.role : null;
    },
    updateRole: (id: string, input: RoleInput) => mutate(() => api.updateRole(id, input)),
    deleteRole: (id: string) => mutate(() => api.deleteRole(id)),
    setStaffRoles: (loginId: string, roleIds: string[]) => mutate(() => api.setStaffRoles(loginId, roleIds)),
    issueStaff: (input: { name: string; role_ids: string[] }) =>
      mutate(async () => setIssued(await api.issueStaff(input))),
  };
}
