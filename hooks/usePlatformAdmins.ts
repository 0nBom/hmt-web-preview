"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  getManagedSchools, getSchoolAdmins, issueSchoolAdmin, reissueSchoolAdminCode, resumeSchoolAdmin, suspendSchoolAdmin,
} from "@/lib/api/endpoints";
import { uniqueBy } from "@/lib/api/uniqueBy";
import { describeError, type DescribedError } from "@/lib/api/errors";
import type { AccountContact, DashboardAccount, School } from "@/lib/api/types";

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
  const seq = useRef(0);
  const accountSeq = useRef(0);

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
      const page = await getSchoolAdmins(target, { limit: 100 });
      if (id !== accountSeq.current) return;
      setAccounts(uniqueBy(page.accounts, (a) => a.user_id));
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
    selectSchool,
    clearError: useCallback(() => setError(null), []),
    dismissIssued: useCallback(() => setIssued(null), []),
    issue: (input: AccountContact) =>
      mutate(async () => {
        const r = await issueSchoolAdmin(schoolId!, input);
        setIssued({ login_id: r.login_id, name: input.name, activation_code: r.activation_code, expires_in: r.expires_in, school: schoolName });
      }),
    suspend: (userId: string) => mutate(() => suspendSchoolAdmin(schoolId!, userId)),
    resume: (userId: string) => mutate(() => resumeSchoolAdmin(schoolId!, userId)),
    reissueCode: (userId: string, login_id: string, name: string) =>
      mutate(async () => {
        const r = await reissueSchoolAdminCode(schoolId!, userId);
        setIssued({ login_id, name, activation_code: r.activation_code, expires_in: r.expires_in, school: schoolName });
      }),
  };
}
