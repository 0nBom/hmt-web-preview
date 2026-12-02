"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createStaffRole, getOverview, getStaffPermissions, getStaffRoles, updateStaffRole } from "@/lib/api/endpoints";
import type { StaffPermissionCatalog, StaffRole, StaffRoleInput } from "@/lib/api/types";
import { uniqueBy } from "@/lib/api/uniqueBy";
import { describeError, type DescribedError } from "@/lib/school/errors";
import type { SchoolContext } from "@/lib/school/types";

type Status = "loading" | "ready" | "error";

/**
 * 역할·권한 화면 상태. 역할과 권한 목록은 서버가 정한다. 서버에는 역할 삭제가 없어서, 쓰지 않으려면 비활성화한다.
 * 저장은 마지막으로 본 버전(version)과 함께 보내서, 다른 곳에서 먼저 바뀌었으면 서버가 거부한다.
 */
export function useStaffRoles() {
  const [status, setStatus] = useState<Status>("loading");
  const [context, setContext] = useState<SchoolContext | null>(null);
  const [roles, setRoles] = useState<StaffRole[]>([]);
  const [catalog, setCatalog] = useState<StaffPermissionCatalog | null>(null);
  const [loadError, setLoadError] = useState<DescribedError | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DescribedError | null>(null);
  const seq = useRef(0);

  const load = useCallback(async (showLoading: boolean) => {
    const id = ++seq.current;
    if (showLoading) {
      setStatus("loading");
      setLoadError(null);
    }
    try {
      const [overview, list, perms] = await Promise.all([getOverview(), getStaffRoles(), getStaffPermissions()]);
      if (id !== seq.current) return;
      setContext({ school: overview.school, admin_login_id: overview.login_id });
      setRoles(uniqueBy(list.roles, (r) => r.id));
      setCatalog(perms);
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

  /** 저장한 역할(성공)이나 null(실패)을 돌려준다. 성공하면 목록을 서버 값으로 다시 맞춘다. */
  const save = useCallback(
    async (role: StaffRole | null, input: StaffRoleInput): Promise<StaffRole | null> => {
      if (busy) return null;
      setBusy(true);
      setError(null);
      try {
        const saved = role ? await updateStaffRole(role.id, { ...input, version: role.version }) : await createStaffRole(input);
        await load(false);
        return saved;
      } catch (e) {
        setError(describeError(e));
        return null;
      } finally {
        setBusy(false);
      }
    },
    [busy, load],
  );

  return {
    status, context, roles, catalog, loadError, busy, error,
    reload: () => load(true),
    clearError: useCallback(() => setError(null), []),
    save,
  };
}
