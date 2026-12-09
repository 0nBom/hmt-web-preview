"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getRolePolicies, saveRolePolicy } from "@/lib/api/endpoints";
import { resetAccess } from "@/lib/api/access";
import { describeError, type DescribedError } from "@/lib/api/errors";
import type { RolePolicy, RolePolicyInput, SchoolRole } from "@/lib/api/types";

type Status = "loading" | "ready" | "error";

/** 직무 구분별 권한 정책 조회·저장. 저장은 한 직무씩, 읽은 version과 함께 보낸다. */
export function useRolePolicies() {
  const [status, setStatus] = useState<Status>("loading");
  const [policies, setPolicies] = useState<RolePolicy[]>([]);
  const [loadError, setLoadError] = useState<DescribedError | null>(null);
  const [busyRole, setBusyRole] = useState<SchoolRole | null>(null);
  const [error, setError] = useState<{ role: SchoolRole; error: DescribedError } | null>(null);
  const [savedRole, setSavedRole] = useState<SchoolRole | null>(null);
  const seq = useRef(0);

  const load = useCallback(async () => {
    const id = ++seq.current;
    setStatus("loading");
    setLoadError(null);
    try {
      const data = await getRolePolicies();
      if (id !== seq.current) return;
      setPolicies(data);
      setStatus("ready");
    } catch (e) {
      if (id !== seq.current) return;
      setLoadError(describeError(e));
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => {
      clearTimeout(t);
      seq.current += 1;
    };
  }, [load]);

  const save = useCallback(
    async (role: SchoolRole, input: RolePolicyInput) => {
      if (busyRole !== null) return;
      setBusyRole(role);
      setError(null);
      setSavedRole(null);
      try {
        const next = await saveRolePolicy(role, input);
        setPolicies((list) => list.map((p) => (p.school_role === next.school_role ? next : p)));
        setSavedRole(role);
        // 내 권한도 바뀔 수 있어서 메뉴가 다시 확인하게 한다.
        resetAccess();
      } catch (e) {
        setError({ role, error: describeError(e) });
      } finally {
        setBusyRole(null);
      }
    },
    [busyRole],
  );

  return { status, policies, loadError, busyRole, error, savedRole, reload: load, save };
}
