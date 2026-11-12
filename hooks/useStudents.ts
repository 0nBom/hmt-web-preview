"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { endSession, getStudents, startDevSession } from "@/lib/cloud/client";
import { describeError, needsSession, type DescribedError } from "@/lib/cloud/errors";
import type { DevSessionInput, StudentSummary } from "@/lib/cloud/types";

/** loading → ready | unauthenticated(세션 필요) | error */
type Status = "loading" | "ready" | "unauthenticated" | "error";

/**
 * 담당 학생 목록 화면 상태. 응답은 요청 번호가 현재와 같을 때만 반영하고,
 * 학생 이름·참조 번호는 이 훅의 메모리에만 둔다(storage·분석 금지).
 */
export function useStudents() {
  const [status, setStatus] = useState<Status>("loading");
  const [students, setStudents] = useState<StudentSummary[]>([]);
  const [error, setError] = useState<DescribedError | null>(null);
  const [busy, setBusy] = useState(false);
  const seq = useRef(0);

  const load = useCallback(async () => {
    const id = ++seq.current;
    setStatus("loading");
    setError(null);
    try {
      const data = await getStudents();
      if (id !== seq.current) return;
      setStudents(data);
      setStatus("ready");
    } catch (e) {
      if (id !== seq.current) return;
      setStudents([]);
      if (needsSession(e)) {
        setStatus("unauthenticated");
        setError(null);
      } else {
        setStatus("error");
        setError(describeError(e));
      }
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

  const startSession = useCallback(
    async (input: DevSessionInput) => {
      if (busy) return;
      setBusy(true);
      setError(null);
      try {
        await startDevSession(input);
        await load();
      } catch (e) {
        setError(describeError(e));
      } finally {
        setBusy(false);
      }
    },
    [busy, load],
  );

  const logout = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    try {
      await endSession();
    } catch {
      // 쿠키가 이미 없거나 서버가 꺼져 있어도 목록 화면은 세션 없음으로 돌린다.
    } finally {
      seq.current += 1;
      setStudents([]);
      setStatus("unauthenticated");
      setBusy(false);
    }
  }, [busy]);

  return { status, students, error, busy, reload: load, startSession, logout };
}
