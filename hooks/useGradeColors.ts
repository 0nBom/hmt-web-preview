"use client";

import { useEffect, useState } from "react";
import { getGradeSettings } from "@/lib/api/endpoints";
import type { GradeColorMap } from "@/lib/record/grades";

/** 학교가 정한 학년별 체육복 색(조회는 모든 교직원). 못 불러오면 기본 색을 쓴다. */
export function useGradeColors(): { colors: GradeColorMap; grades: number[] } {
  const [state, setState] = useState<{ colors: GradeColorMap; grades: number[] }>({ colors: {}, grades: [] });
  useEffect(() => {
    const ctl = new AbortController();
    getGradeSettings(ctl.signal)
      .then((r) => setState({ colors: Object.fromEntries(r.grades.map((g) => [g.grade, g.uniform_color])), grades: r.grades.map((g) => g.grade) }))
      .catch(() => {});
    return () => ctl.abort();
  }, []);
  return state;
}
