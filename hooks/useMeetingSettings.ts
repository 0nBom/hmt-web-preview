"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getMeetingPolicy, saveMeetingPolicy } from "@/lib/api/endpoints";
import { describeError as describeApiError, type DescribedError } from "@/lib/api/errors";
import type { MeetingPolicy } from "@/lib/api/types";

type Status = "loading" | "ready" | "error";

const describeError = (e: unknown) =>
  describeApiError(e, {
    INVALID_REQUEST: { title: "입력값을 확인해 주세요", message: "날짜가 올바른지(2월 29일은 안 돼요), 졸업 기준은 월·일을 함께 입력했는지 확인해 주세요." },
  });

/** 학교 관리자의 회의 설정: 학년도·졸업 기준·워터마크 정책. */
export function useMeetingSettings() {
  const [status, setStatus] = useState<Status>("loading");
  const [policy, setPolicy] = useState<MeetingPolicy | null>(null);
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
      const p = await getMeetingPolicy();
      if (id !== seq.current) return;
      setPolicy(p);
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
    status, policy, loadError, busy, error, savedKey,
    reload: load,
    clearError: () => setError(null),
    savePolicy: (input: Omit<MeetingPolicy, "version">) =>
      run("policy", async () => {
        if (!policy) return;
        setPolicy(await saveMeetingPolicy({ ...input, version: policy.version }));
      }),
  };
}
