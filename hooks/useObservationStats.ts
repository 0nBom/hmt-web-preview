"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as api from "@/lib/school/client";
import { describeError, type DescribedError } from "@/lib/school/errors";
import type { SchoolContext } from "@/lib/school/types";
import type { ObservationStats } from "@/lib/stats/types";

type Status = "loading" | "ready" | "error";

/** 관찰 통계 화면 상태: 학교 정보와 집계값을 한 번에 불러온다. 필터는 화면이 들고 클라이언트에서 집계한다. */
export function useObservationStats() {
  const [status, setStatus] = useState<Status>("loading");
  const [context, setContext] = useState<SchoolContext | null>(null);
  const [stats, setStats] = useState<ObservationStats | null>(null);
  const [error, setError] = useState<DescribedError | null>(null);
  const seq = useRef(0);

  const load = useCallback(async () => {
    const id = ++seq.current;
    setStatus("loading");
    setError(null);
    try {
      const [ctx, s] = await Promise.all([api.getContext(), api.getObservationStats()]);
      if (id !== seq.current) return;
      setContext(ctx);
      setStats(s);
      setStatus("ready");
    } catch (e) {
      if (id !== seq.current) return;
      setError(describeError(e));
      setStatus("error");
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

  return { status, context, stats, error, reload: load };
}
