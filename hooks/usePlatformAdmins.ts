"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getAdminAccounts, getSchools, issueAdminAccount } from "@/lib/platform/client";
import { describeError, type DescribedError } from "@/lib/platform/errors";
import type { AdminAccount, IssuedAccount, School } from "@/lib/platform/types";

type Status = "loading" | "ready" | "error";

/**
 * 학교 관리자 계정 발급 화면 상태.
 * 발급 직후의 활성화 코드는 이 훅의 메모리(issued)에만 두고, 닫으면 사라진다(storage·로그 금지).
 */
export function usePlatformAdmins() {
  const [status, setStatus] = useState<Status>("loading");
  const [schools, setSchools] = useState<School[]>([]);
  const [accounts, setAccounts] = useState<AdminAccount[]>([]);
  const [loadError, setLoadError] = useState<DescribedError | null>(null);
  const [issuing, setIssuing] = useState(false);
  const [issueError, setIssueError] = useState<DescribedError | null>(null);
  const [issued, setIssued] = useState<IssuedAccount | null>(null);
  const seq = useRef(0);

  const load = useCallback(async (showLoading: boolean) => {
    const id = ++seq.current;
    if (showLoading) {
      setStatus("loading");
      setLoadError(null);
    }
    try {
      const [s, a] = await Promise.all([getSchools(), getAdminAccounts()]);
      if (id !== seq.current) return;
      setSchools(s);
      setAccounts(a);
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

  /** 발급에 성공하면 true. 다음 아이디가 바뀌므로 학교·내역을 조용히 다시 불러온다. */
  const issue = useCallback(
    async (schoolCode: string): Promise<boolean> => {
      if (issuing) return false;
      setIssuing(true);
      setIssueError(null);
      setIssued(null);
      try {
        const result = await issueAdminAccount(schoolCode);
        setIssued(result);
        await load(false);
        return true;
      } catch (e) {
        setIssueError(describeError(e));
        // 한도 도달·학교 없음처럼 목록이 달라졌을 수 있으니 다시 불러온다.
        await load(false);
        return false;
      } finally {
        setIssuing(false);
      }
    },
    [issuing, load],
  );

  const dismissIssued = useCallback(() => setIssued(null), []);
  const clearIssueError = useCallback(() => setIssueError(null), []);

  return {
    status,
    schools,
    accounts,
    loadError,
    issuing,
    issueError,
    issued,
    reload: () => load(true),
    issue,
    dismissIssued,
    clearIssueError,
  };
}
