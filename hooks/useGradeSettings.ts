"use client";

import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getGradeSettings, saveGradeColor } from "@/lib/api/endpoints";
import { describeError } from "@/lib/api/errors";
import type { SchoolGradeSetting } from "@/lib/api/types";
import { queryKeys } from "@/lib/query/keys";

type GradeSettings = { grades: SchoolGradeSetting[] };

/** 학년별 색상 설정 조회·저장. 저장은 한 학년씩 보내고, 한 번에 하나만 실행한다. */
export function useGradeSettings() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: queryKeys.gradeSettings,
    queryFn: ({ signal }) => getGradeSettings(signal),
    // useGradeColors와 같은 캐시. 설정 화면은 열 때마다 새로 읽는다.
    staleTime: 0,
  });
  const mutation = useMutation({
    mutationFn: ({ grade, color }: { grade: number; color: string | null }) => saveGradeColor(grade, color),
    onSuccess: (next) =>
      client.setQueryData<GradeSettings>(queryKeys.gradeSettings, (old) => (old ? { grades: old.grades.map((g) => (g.grade === next.grade ? next : g)) } : old)),
  });

  const saveError = useMemo(() => (mutation.error ? describeError(mutation.error) : null), [mutation.error]);

  return {
    query,
    grades: query.data?.grades ?? [],
    /** 저장 중인 학년. 없으면 null */
    busyGrade: mutation.isPending ? mutation.variables.grade : null,
    /** 방금 저장에 성공한 학년. 없으면 null */
    savedGrade: mutation.isSuccess ? mutation.variables.grade : null,
    /** 저장 실패(조회 실패와 따로) */
    saveError,
    save: (grade: number, color: string | null) => {
      if (!mutation.isPending) mutation.mutate({ grade, color });
    },
  };
}
