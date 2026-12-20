"use client";

import { useCallback, useMemo, useState } from "react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { deleteObservation, getMyObservations, updateObservation } from "@/lib/api/endpoints";
import { describeError as describeApiError, type DescribedError } from "@/lib/api/errors";
import { uniqueBy } from "@/lib/api/uniqueBy";
import { OBSERVATION_PAGE, type ObservationRecord, type ObservationUpdate } from "@/lib/api/types";
import { invalidateAfterObservation } from "@/lib/query/invalidate";
import { queryKeys } from "@/lib/query/keys";

const describeError = (e: unknown) =>
  describeApiError(e, { FORBIDDEN: { title: "볼 수 없어요", message: "관찰 기록을 쓸 수 있는 계정만 내 기록을 볼 수 있어요." } });

/** 내가 직접 쓴 관찰 기록(현재 학년도, 최신순). 50건씩 불러오고 "더 보기"로 이어 받는다. 기록은 쿼리 캐시(메모리)에만 둔다. */
export function useMyObservations() {
  const client = useQueryClient();
  const query = useInfiniteQuery({
    queryKey: queryKeys.myObservations,
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) => getMyObservations({ limit: OBSERVATION_PAGE, offset: pageParam }, signal),
    // 다음 쪽은 지금까지 받은 기록 수부터 이어 받는다.
    getNextPageParam: (last, pages) => (last.has_more ? pages.reduce((n, p) => n + p.rows.length, 0) : undefined),
    select: (data) => uniqueBy(data.pages.flatMap((p) => p.rows), (r) => r.id),
  });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<DescribedError | null>(null);
  /** 수정·삭제를 마친 뒤 목록과 통계를 다시 읽는다. 409(다른 곳에서 먼저 바뀜)면 최신 기록을 읽어 와서 다시 확인하게 한다. */
  const run = useCallback(async (record: ObservationRecord, action: (version: number) => Promise<unknown>): Promise<boolean> => {
    if (busyId !== null) return false;
    if (record.version === undefined) {
      setActionError({ title: "수정할 수 없어요", message: "기록 버전을 알 수 없어요. 화면을 새로 불러온 뒤 다시 시도해 주세요." });
      return false;
    }
    setBusyId(record.id);
    setActionError(null);
    try {
      await action(record.version);
      await invalidateAfterObservation(client);
      return true;
    } catch (e) {
      setActionError(describeError(e));
      void client.invalidateQueries({ queryKey: queryKeys.myObservations });
      return false;
    } finally {
      setBusyId(null);
    }
  }, [busyId, client]);
  const update = useCallback((record: ObservationRecord, input: Omit<ObservationUpdate, "version">) => run(record, (version) => updateObservation(record.id, { ...input, version })), [run]);
  const remove = useCallback((record: ObservationRecord) => run(record, (version) => deleteObservation(record.id, version)), [run]);

  return {
    query,
    update,
    remove,
    busyId,
    actionError,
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
