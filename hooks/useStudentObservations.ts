"use client";

import { useMemo } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { getStudent, getStudentObservations, getStudentProgress } from "@/lib/api/endpoints";
import { describeError as describeApiError } from "@/lib/api/errors";
import { uniqueBy } from "@/lib/api/uniqueBy";
import { OBSERVATION_PAGE } from "@/lib/api/types";
import { queryKeys } from "@/lib/query/keys";

const describeError = (e: unknown) =>
  describeApiError(e, {
    NOT_FOUND: { title: "볼 수 없는 학생이에요", message: "담당 반 학생이 아니거나 기록 열람 권한이 없어요. 학생 명단에서 다시 골라 주세요." },
    FORBIDDEN: { title: "열람 권한이 없어요", message: "관찰 기록은 담임(담당 반)·학맞통 담당자·학교 관리자만 볼 수 있어요." },
  });

const NO_ROWS: never[] = [];

/** 한 학생의 관찰 기록(최신순). 50건씩 불러오고 "더 보기"로 이어 받는다. 기록은 쿼리 캐시(메모리)에만 둔다. */
export function useStudentObservations(studentId: string) {
  const query = useInfiniteQuery({
    queryKey: queryKeys.studentObservations(studentId),
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) => getStudentObservations(studentId, { limit: OBSERVATION_PAGE, offset: pageParam }, signal),
    getNextPageParam: (last, pages) => (last.has_more ? pages.reduce((n, p) => n + p.rows.length, 0) : undefined),
    select: (data) => uniqueBy(data.pages.flatMap((p) => p.rows), (r) => r.id),
  });
  // 이름은 있으면 보여 준다(못 받아도 기록 열람에는 영향 없다).
  const student = useQuery({ queryKey: queryKeys.student(studentId), queryFn: ({ signal }) => getStudent(studentId, signal), enabled: query.isSuccess });

  return {
    query,
    name: student.data?.display_name ?? null,
    rows: query.data ?? NO_ROWS,
    hasMore: query.hasNextPage,
    loadError: useMemo(() => (query.isError && !query.isFetchNextPageError ? describeError(query.error) : null), [query.isError, query.isFetchNextPageError, query.error]),
    moreError: useMemo(() => (query.isFetchNextPageError ? describeError(query.error) : null), [query.isFetchNextPageError, query.error]),
    loadingMore: query.isFetchingNextPage,
    more: () => {
      if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
    },
  };
}

/** 한 학생의 사례회의·지원 진행 내역. 이력이 없으면 빈 목록이고, 조회 실패는 오류로 따로 둔다. */
export function useStudentProgress(studentId: string) {
  const query = useQuery({ queryKey: queryKeys.studentProgress(studentId), queryFn: ({ signal }) => getStudentProgress(studentId, signal) });
  return { query, rows: query.data ?? NO_ROWS_PROGRESS, error: query.isError ? describeError(query.error) : null };
}
const NO_ROWS_PROGRESS: never[] = [];
