"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getMyObservations } from "@/lib/api/endpoints";
import { describeError as describeApiError, type DescribedError } from "@/lib/api/errors";
import { OBSERVATION_PAGE, type ObservationRecord } from "@/lib/api/types";

type Status = "loading" | "ready" | "error";

const describeError = (e: unknown) =>
  describeApiError(e, { FORBIDDEN: { title: "볼 수 없어요", message: "관찰 기록을 쓸 수 있는 계정만 내 기록을 볼 수 있어요." } });

/** 내가 직접 쓴 관찰 기록(현재 학년도, 최신순). 50건씩 불러오고 "더 보기"로 이어 받는다. 기록은 이 훅의 메모리에만 둔다. */
export function useMyObservations() {
  const [status, setStatus] = useState<Status>("loading");
  const [rows, setRows] = useState<ObservationRecord[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<DescribedError | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const seq = useRef(0);

  const load = useCallback(async () => {
    const id = ++seq.current;
    setStatus("loading");
    setError(null);
    try {
      const page = await getMyObservations({ limit: OBSERVATION_PAGE, offset: 0 });
      if (id !== seq.current) return;
      setRows(page.rows);
      setHasMore(page.has_more);
      setStatus("ready");
    } catch (e) {
      if (id !== seq.current) return;
      setError(describeError(e));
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

  const more = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    const id = seq.current;
    setLoadingMore(true);
    try {
      const page = await getMyObservations({ limit: OBSERVATION_PAGE, offset: rows.length });
      if (id !== seq.current) return;
      setRows((r) => [...r, ...page.rows.filter((n) => !r.some((o) => o.id === n.id))]);
      setHasMore(page.has_more);
    } catch (e) {
      if (id === seq.current) setError(describeError(e));
    } finally {
      setLoadingMore(false);
    }
  }, [rows.length, hasMore, loadingMore]);

  return { status, rows, hasMore, error, loadingMore, reload: load, more };
}
