"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getEducationObservationStats, getManagedSchools } from "@/lib/api/endpoints";
import { describeError, type DescribedError } from "@/lib/api/errors";
import type { ObservationStats, School } from "@/lib/api/types";
import { customQuery, defaultCustomRange, periodRange, yearRange, type CustomRange } from "@/lib/support/derive";

export type EducationPeriod = "month" | "lastMonth" | "year";
export const EDUCATION_PERIODS: { id: EducationPeriod; label: string }[] = [
  { id: "month", label: "이번 달" },
  { id: "lastMonth", label: "지난 달" },
  { id: "year", label: "올해" },
];

/** 미리 정한 기간 또는 달력으로 직접 정한 기간 */
export type EducationPeriodChoice = EducationPeriod | "custom";

type Status = "loading" | "ready" | "error";

/** 교육청 담당의 관찰 통계 화면 상태. 관할 학교 목록과 고른 기간·학교의 집계를 불러온다. */
export function useEducationStats() {
  const [period, setPeriodState] = useState<EducationPeriodChoice>("year");
  /** 직접 정한 기간(시작일·종료일 모두 포함). 처음 "직접 설정"을 고르면 이번 달 1일~오늘로 채운다. */
  const [custom, setCustom] = useState<CustomRange | null>(null);
  /** 조회할 학교. null이면 관할 학교 전체(서버에 한 번만 묻는다). */
  const [schoolIds, setSchoolIds] = useState<string[] | null>(null);
  const [schools, setSchools] = useState<School[]>([]);
  const [stats, setStats] = useState<ObservationStats | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<DescribedError | null>(null);
  const seq = useRef(0);

  const schoolIdsKey = schoolIds === null ? "all" : schoolIds.join(",");
  const customKey = custom ? `${custom.from}~${custom.to}` : "";
  const load = useCallback(async () => {
    const n = ++seq.current;
    setStatus("loading");
    setError(null);
    const now = new Date();
    const range = period === "custom" && custom ? customQuery(custom) : period === "year" || period === "custom" ? yearRange(now) : periodRange(period, now);
    try {
      // 여러 학교는 school_id를 반복해서 한 번에 묻는다. 비우면 관할 전체다.
      const [list, result] = await Promise.all([
        getManagedSchools(),
        getEducationObservationStats({ ...range, bucket: "month", school_id: schoolIds }),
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
    // custom 객체 대신 값으로 비교해, 적용한 기간이 바뀔 때만 다시 받는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, customKey, schoolIdsKey]);

  useEffect(() => {
    // 마운트·기간·학교가 바뀔 때 불러온다.
    const t = setTimeout(load, 0);
    return () => {
      clearTimeout(t);
      seq.current += 1;
    };
  }, [load]);

  const setPeriod = useCallback((next: EducationPeriodChoice) => {
    setPeriodState(next);
    if (next === "custom") setCustom((c) => c ?? defaultCustomRange(new Date()));
  }, []);

  return { period, setPeriod, custom, setCustom, schoolIds, setSchoolIds, schools, stats, status, error, reload: load };
}
