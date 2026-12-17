"use client";

import { useQuery } from "@tanstack/react-query";
import { getGradeSettings } from "@/lib/api/endpoints";
import type { GradeColorMap } from "@/lib/record/grades";
import { queryKeys } from "@/lib/query/keys";

const EMPTY: { colors: GradeColorMap; grades: number[] } = { colors: {}, grades: [] };

/** 학교가 정한 학년별 색상(조회는 모든 교직원). 못 불러오면 기본 색을 쓴다. useGradeSettings와 같은 캐시를 쓴다. */
export function useGradeColors(): { colors: GradeColorMap; grades: number[] } {
  const { data } = useQuery({
    queryKey: queryKeys.gradeSettings,
    queryFn: ({ signal }) => getGradeSettings(signal),
    staleTime: 5 * 60_000,
    select: (r) => ({ colors: Object.fromEntries(r.grades.map((g) => [g.grade, g.uniform_color])) as GradeColorMap, grades: r.grades.map((g) => g.grade) }),
  });
  return data ?? EMPTY;
}
