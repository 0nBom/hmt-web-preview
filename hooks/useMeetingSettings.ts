"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getAccounts, getMe, listAllAccounts, getMeetingGrants, getMeetingPolicy, saveMeetingGrants, saveMeetingPolicy } from "@/lib/api/endpoints";
import { describeError as describeApiError, type DescribedError } from "@/lib/api/errors";
import type { MeetingPolicy } from "@/lib/api/types";
import { uniqueBy } from "@/lib/api/uniqueBy";

type Status = "loading" | "ready" | "error";
export type Person = { user_id: string; login_id: string; name: string | null; self: boolean };

const describeError = (e: unknown) =>
  describeApiError(e, {
    INVALID_REQUEST: { title: "입력값을 확인해 주세요", message: "날짜가 올바른지(2월 29일은 안 돼요), 졸업 기준은 월·일을 함께 입력했는지 확인해 주세요." },
  });

/** 학교 관리자의 회의 설정: 학년도·졸업 기준·워터마크 정책과 교직원별 회의 권한 위임. */
export function useMeetingSettings() {
  const [status, setStatus] = useState<Status>("loading");
  const [policy, setPolicy] = useState<MeetingPolicy | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  /** user_id → 위임된 권한 */
  const [grants, setGrants] = useState<Record<string, string[]>>({});
  const [loadError, setLoadError] = useState<DescribedError | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DescribedError | null>(null);
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const seq = useRef(0);

  const load = useCallback(async () => {
    const id = ++seq.current;
    setStatus("loading");
    setLoadError(null);
    try {
      const [p, g, accounts, me] = await Promise.all([getMeetingPolicy(), getMeetingGrants(), listAllAccounts((after) => getAccounts({ after, limit: 100 })), getMe()]);
      if (id !== seq.current) return;
      const byUser: Record<string, string[]> = {};
      for (const grant of g.grants) (byUser[grant.user_id] ??= []).push(grant.permission);
      const staff = uniqueBy(accounts.accounts, (a) => a.user_id)
        .filter((a) => a.user_id !== me.id)
        .map((a) => ({ user_id: a.user_id, login_id: a.login_id, name: a.name, self: false }));
      setPolicy(p);
      setGrants(byUser);
      setPeople([{ user_id: me.id, login_id: me.login_id, name: null, self: true }, ...staff]);
      setStatus("ready");
    } catch (e) {
      if (id !== seq.current) return;
      setStatus("error");
      setLoadError(describeError(e));
    }
  }, []);

  useEffect(() => {
    // 마운트 직후 한 번 불러온다.
    const t = setTimeout(load, 0);
    return () => {
      clearTimeout(t);
      seq.current += 1;
    };
  }, [load]);

  const run = useCallback(
    async (key: string, action: () => Promise<void>): Promise<boolean> => {
      if (busy) return false;
      setBusy(true);
      setError(null);
      setSavedKey(null);
      try {
        await action();
        setSavedKey(key);
        return true;
      } catch (e) {
        setError(describeError(e));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [busy],
  );

  return {
    status, policy, people, grants, loadError, busy, error, savedKey,
    reload: load,
    clearError: () => setError(null),
    savePolicy: (input: Omit<MeetingPolicy, "version">) =>
      run("policy", async () => {
        if (!policy) return;
        setPolicy(await saveMeetingPolicy({ ...input, version: policy.version }));
      }),
    saveGrants: (userId: string, permissions: string[]) =>
      run(`grant:${userId}`, async () => {
        const result = await saveMeetingGrants(userId, permissions);
        setGrants((prev) => ({ ...prev, [userId]: result.grants.filter((x) => x.user_id === userId).map((x) => x.permission) }));
      }),
  };
}
