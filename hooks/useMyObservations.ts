"use client";

import { useMemo } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { getMyObservations } from "@/lib/api/endpoints";
import { describeError as describeApiError } from "@/lib/api/errors";
import { uniqueBy } from "@/lib/api/uniqueBy";
import { OBSERVATION_PAGE } from "@/lib/api/types";
import { queryKeys } from "@/lib/query/keys";

const describeError = (e: unknown) =>
  describeApiError(e, { FORBIDDEN: { title: "볼 수 없어요", message: "관찰 기록을 쓸 수 있는 계정만 내 기록을 볼 수 있어요." } });

/** 내가 직접 쓴 관찰 기록(현재 학년도, 최신순). 50건씩 불러오고 "더 보기"로 이어 받는다. 기록은 쿼리 캐시(메모리)에만 둔다. */
export function useMyObservations() {
  const query = useInfiniteQuery({
    queryKey: queryKeys.myObservations,
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) => getMyObservations({ limit: OBSERVATION_PAGE, offset: pageParam }, signal),
    // 다음 쪽은 지금까지 받은 기록 수부터 이어 받는다.
    getNextPageParam: (last, pages) => (last.has_more ? pages.reduce((n, p) => n + p.rows.length, 0) : undefined),
    select: (data) => uniqueBy(data.pages.flatMap((p) => p.rows), (r) => r.id),
  });
  return {
    query,
    rows: query.data ?? NO_ROWS,
    hasMore: query.hasNextPage,
    /** 처음부터 못 읽은 경우만. 이어 받기 실패는 moreError */
    loadError: useMemo(() => (query.isError && !query.isFetchNextPageError ? describeError(query.error) : null), [query.isError, query.isFetchNextPageError, query.error]),
    moreError: useMemo(() => (query.isFetchNextPageError ? describeError(query.error) : null), [query.isFetchNextPageError, query.error]),
    loadingMore: query.isFetchingNextPage,
    more: () => {
      if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
    },
  };
}

const NO_ROWS: never[] = [];
