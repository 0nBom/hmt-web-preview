"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getEducationObservationStats, getManagedSchools } from "@/lib/api/endpoints";
import { describeError, type DescribedError } from "@/lib/api/errors";
import type { ObservationStats, School } from "@/lib/api/types";
import { periodRange, yearRange } from "@/lib/support/derive";

export type EducationPeriod = "month" | "lastMonth" | "year";
export const EDUCATION_PERIODS: { id: EducationPeriod; label: string }[] = [
  { id: "month", label: "이번 달" },
  { id: "lastMonth", label: "지난 달" },
  { id: "year", label: "올해" },
];

type Status = "loading" | "ready" | "error";

/** 교육청 담당의 관찰 통계 화면 상태. 관할 학교 목록과 고른 기간·학교의 집계를 불러온다. */
export function useEducationStats() {
  const [period, setPeriod] = useState<EducationPeriod>("year");
  const [schoolId, setSchoolId] = useState<string | null>(null);
  const [schools, setSchools] = useState<School[]>([]);
  const [stats, setStats] = useState<ObservationStats | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<DescribedError | null>(null);
  const seq = useRef(0);

  const load = useCallback(async () => {
    const n = ++seq.current;
    setStatus("loading");
    setError(null);
    const now = new Date();
    const range = period === "year" ? yearRange(now) : periodRange(period, now);
    try {
      const [list, result] = await Promise.all([
        getManagedSchools(),
        getEducationObservationStats({ ...range, bucket: "month", school_id: schoolId }),
      ]);
      if (n !== seq.current) return;
      setSchools(list.schools);
      setStats(result);
      setStatus("ready");
    } catch (e) {
      if (n !== seq.current) return;
      setStatus("error");
      setError(describeError(e));
    }
  }, [period, schoolId]);

  useEffect(() => {
    // 마운트·기간·학교가 바뀔 때 불러온다.
    const t = setTimeout(load, 0);
    return () => {
      clearTimeout(t);
      seq.current += 1;
    };
  }, [load]);

  return { period, setPeriod, schoolId, setSchoolId, schools, stats, status, error, reload: load };
}
