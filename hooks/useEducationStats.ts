"use client";

import { useCallback, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getEducationObservationStats, getManagedSchools } from "@/lib/api/endpoints";
import { useToday } from "@/hooks/useToday";
import { queryKeys } from "@/lib/query/keys";
import { customQuery, defaultCustomRange, periodRange, yearRange, type CustomRange } from "@/lib/support/derive";

export type EducationPeriod = "month" | "lastMonth" | "year";
export const EDUCATION_PERIODS: { id: EducationPeriod; label: string }[] = [
  { id: "month", label: "이번 달" },
  { id: "lastMonth", label: "지난 달" },
  { id: "year", label: "올해" },
];

/** 미리 정한 기간 또는 달력으로 직접 정한 기간 */
export type EducationPeriodChoice = EducationPeriod | "custom";

const NO_SCHOOLS: never[] = [];

/** 교육청 담당의 관찰 통계 화면 상태. 관할 학교 목록과 고른 기간·학교의 집계를 불러온다. */
export function useEducationStats() {
  const [period, setPeriodState] = useState<EducationPeriodChoice>("year");
  /** 직접 정한 기간(시작일·종료일 모두 포함). 처음 "직접 설정"을 고르면 이번 달 1일~오늘로 채운다. */
  const [custom, setCustom] = useState<CustomRange | null>(null);
  /** 조회할 학교. null이면 관할 학교 전체(서버에 한 번만 묻는다). */
  const [schoolIds, setSchoolIds] = useState<string[] | null>(null);

  // 오늘 날짜는 렌더 중에 new Date()로 읽지 않는다(서버에서 처음 그릴 때는 null이라 통계는 브라우저에서 받는다).
  const today = useToday();
  const range = (() => {
    if (period === "custom" && custom) return customQuery(custom);
    if (!today) return null;
    const now = new Date(`${today}T12:00:00+09:00`);
    return period === "year" || period === "custom" ? yearRange(now) : periodRange(period, now);
  })();
  // 여러 학교는 school_id를 반복해서 한 번에 묻는다. 비우면 관할 전체다.
  const statsQuery = { ...range, bucket: "month" as const, school_id: schoolIds };

  const schools = useQuery({
    queryKey: queryKeys.managedSchools,
    queryFn: ({ signal }) => getManagedSchools(signal),
    select: (r) => r.schools,
  });
  const stats = useQuery({
    queryKey: queryKeys.educationStats(statsQuery),
    enabled: range !== null,
    queryFn: ({ signal }) => getEducationObservationStats(statsQuery, signal),
    // 기간·학교를 바꾸는 동안에는 이전 집계를 그대로 보여 준다.
    placeholderData: keepPreviousData,
  });

  const setPeriod = useCallback((next: EducationPeriodChoice) => {
    setPeriodState(next);
    if (next === "custom") setCustom((c) => c ?? defaultCustomRange(new Date()));
  }, []);

  return { period, setPeriod, custom, setCustom, schoolIds, setSchoolIds, schools: schools.data ?? NO_SCHOOLS, schoolsQuery: schools, stats };
}
