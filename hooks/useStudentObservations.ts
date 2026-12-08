"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getStudent, getStudentObservations } from "@/lib/api/endpoints";
import { describeError as describeApiError, type DescribedError } from "@/lib/api/errors";
import { OBSERVATION_PAGE, type ObservationRecord } from "@/lib/api/types";

type Status = "loading" | "ready" | "error";

const describeError = (e: unknown) =>
  describeApiError(e, {
    NOT_FOUND: { title: "볼 수 없는 학생이에요", message: "담당 반 학생이 아니거나 기록 열람 권한이 없어요. 학생 명단에서 다시 골라 주세요." },
    FORBIDDEN: { title: "열람 권한이 없어요", message: "관찰 기록은 담임(담당 반)·학맞통 담당자·학교 관리자만 볼 수 있어요." },
  });

/** 한 학생의 관찰 기록(최신순). 50건씩 불러오고 "더 보기"로 이어 받는다. 기록은 이 훅의 메모리에만 둔다. */
export function useStudentObservations(studentId: string) {
  const [status, setStatus] = useState<Status>("loading");
  const [rows, setRows] = useState<ObservationRecord[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [name, setName] = useState<string | null>(null);
  const [error, setError] = useState<DescribedError | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const seq = useRef(0);

  const load = useCallback(async () => {
    const id = ++seq.current;
    setStatus("loading");
    setError(null);
    try {
      const page = await getStudentObservations(studentId, { limit: OBSERVATION_PAGE, offset: 0 });
      if (id !== seq.current) return;
      setRows(page.rows);
      setHasMore(page.has_more);
      setStatus("ready");
      // 이름은 있으면 보여 준다(못 받아도 기록 열람에는 영향 없다).
      getStudent(studentId).then((s) => id === seq.current && setName(s.display_name)).catch(() => {});
    } catch (e) {
      if (id !== seq.current) return;
      setError(describeError(e));
      setStatus("error");
    }
  }, [studentId]);

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => {
      clearTimeout(t);
      seq.current += 1;
    };
  }, [load]);

  const more = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    const id = seq.current;
    setLoadingMore(true);
    try {
      const page = await getStudentObservations(studentId, { limit: OBSERVATION_PAGE, offset: rows.length });
      if (id !== seq.current) return;
      setRows((r) => [...r, ...page.rows.filter((n) => !r.some((o) => o.id === n.id))]);
      setHasMore(page.has_more);
    } catch (e) {
      if (id === seq.current) setError(describeError(e));
    } finally {
      setLoadingMore(false);
    }
  }, [studentId, rows.length, hasMore, loadingMore]);

  return { status, rows, hasMore, name, error, loadingMore, reload: load, more };
}
