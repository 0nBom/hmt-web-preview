"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { createMeetingFromDetection, getMeetingCandidates, getAllMeetings, getSchoolObservationStats } from "@/lib/api/endpoints";
import { describeError, type DescribedError } from "@/lib/api/errors";
import type { CandidateReason, Meeting, MeetingCandidate } from "@/lib/api/types";
import { uniqueBy } from "@/lib/api/uniqueBy";
import { useToday } from "@/hooks/useToday";
import { queryKeys } from "@/lib/query/keys";
import { customQuery, customRangeError, defaultCustomRange, periodRange, type CustomRange, type PeriodChoice } from "@/lib/support/derive";
import { mergeStats } from "@/lib/support/mergeStats";

const MAX_PAGES = 20;
const NO_CANDIDATES: MeetingCandidate[] = [];
const NO_MEETINGS: never[] = [];

type CandidateRead = { students: MeetingCandidate[]; moreCursor: string | null };

/** 후보를 cursor부터 이어서 읽는다. 페이지 상한(MAX_PAGES)에 걸리면 남은 쪽의 커서를 돌려준다. */
async function readCandidates(start: string | null, signal?: AbortSignal): Promise<CandidateRead> {
  const all: MeetingCandidate[] = [];
  let after: string | null = start;
  for (let i = 0; i < MAX_PAGES; i += 1) {
    const page = await getMeetingCandidates(after, signal);
    all.push(...page.students);
    after = page.next_cursor === after ? null : page.next_cursor;
    if (!after) break;
  }
  return { students: uniqueBy(all, (c) => c.enrollment_id), moreCursor: after };
}

/**
 * 감지 학생 통계 화면 데이터(학교 관리자): 회의 후보(감지 학생)·기간별 관찰 통계·회의 목록을 불러온다.
 * 통계와 회의 목록은 못 읽어도 후보만으로 화면을 그린다.
 * 기간·학년은 통계에만 영향을 주므로, 둘을 바꿀 때는 통계만 다시 받고 후보·회의 목록은 다시 받지 않는다.
 * 통계 API는 학년을 하나만 받아서, 학년을 여러 개 고르면 학년마다 동시에 받아 합친다(null은 전체 학년, 한 번만 호출).
 * 회의를 확정하면 후보·회의 목록 캐시가 무효화돼 다시 읽는다(lib/query/invalidate.ts).
 */
export function useDetections() {
  const client = useQueryClient();
  const [period, setPeriodState] = useState<PeriodChoice>("month");
  /** 직접 정한 기간(시작일·종료일 모두 포함). 처음 "직접 설정"을 고르면 이번 달 1일~오늘로 채운다. */
  const [custom, setCustom] = useState<CustomRange | null>(null);
  const [grades, setGradesState] = useState<number[] | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [starting, setStarting] = useState<string | null>(null);
  const [actionError, setActionError] = useState<DescribedError | null>(null);
  // 같은 감지 사유로 다시 눌러도 회의가 하나만 생기도록, 사유마다 멱등 키를 하나씩 쓴다.
  const keys = useRef(new Map<string, string>());

  const candidatesQuery = useQuery({
    queryKey: queryKeys.meetingCandidates,
    queryFn: ({ signal }) => readCandidates(null, signal),
    // 다른 단말에서 기록·신고한 내용이 반영되도록, 이 화면으로 돌아오면 다시 읽는다(입력 화면이 아니라 안전하다).
    refetchOnWindowFocus: true,
  });
  // 회의 목록을 못 읽어도 후보 화면은 그린다(실패를 0건으로 보이지 않게 meetingsFailed로 따로 알린다).
  const meetingsQuery = useQuery({
    queryKey: queryKeys.meetings({}),
    queryFn: ({ signal }) => getAllMeetings({}, signal),
    refetchOnWindowFocus: true,
    retry: false,
  });
  const meetingList = useMemo(() => (meetingsQuery.data ? uniqueBy(meetingsQuery.data.meetings, (m) => m.id) : NO_MEETINGS), [meetingsQuery.data]);

  // 오늘 날짜는 렌더 중에 new Date()로 읽지 않는다(서버에서 처음 그릴 때는 null이라 통계는 브라우저에서 받는다).
  const today = useToday();
  const statsRange = useMemo(() => {
    if (!today) return null;
    // 직접 정한 기간이 맞지 않으면(오늘 이후·뒤바뀜·366일 초과) 받지 않고 화면의 안내 문구만 보이게 둔다.
    if (period === "custom" && (!custom || customRangeError(custom, today))) return null;
    return period === "custom" && custom ? customQuery(custom) : periodRange(period === "custom" ? "month" : period, new Date(`${today}T12:00:00+09:00`));
  }, [period, custom, today]);
  const statsQuery = useQuery({
    queryKey: queryKeys.schoolStats({ range: statsRange, grades }),
    enabled: statsRange !== null,
    queryFn: async ({ signal }) => {
      const targets: (number | null)[] = grades === null ? [null] : grades;
      const parts = await Promise.all(targets.map((g) => getSchoolObservationStats({ ...statsRange!, bucket: "month", grade: g }, signal)));
      return mergeStats(parts);
    },
    // 받는 동안에는 이전 통계를 그대로 둔다.
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: true,
  });

  const loadError = useMemo(() => (candidatesQuery.isError ? describeError(candidatesQuery.error) : null), [candidatesQuery.isError, candidatesQuery.error]);
  const statsError = useMemo(() => (statsQuery.isError ? describeError(statsQuery.error) : null), [statsQuery.isError, statsQuery.error]);

  const setPeriod = useCallback((next: PeriodChoice) => {
    setPeriodState(next);
    if (next === "custom") {
      setCustom((c) => c ?? defaultCustomRange(new Date()));
    }
  }, []);

  /** 고른 학년. 비어 있으면 무시하고, 모든 학년이면 null(전체)로 바꿔 한 번만 호출하게 한다. */
  const setGrades = useCallback((next: number[] | null, all: number[]) => {
    if (next !== null && next.length === 0) return;
    const sorted = next === null ? null : [...new Set(next)].sort((a, b) => a - b);
    setGradesState(sorted !== null && all.length > 0 && all.every((g) => sorted.includes(g)) ? null : sorted);
  }, []);

  const moreCursor = candidatesQuery.data?.moreCursor ?? null;
  /** 상한 때문에 남은 후보를 이어서 불러와 캐시에 붙인다. */
  const loadMore = useCallback(async () => {
    if (!moreCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const more = await readCandidates(moreCursor);
      client.setQueryData<CandidateRead>(queryKeys.meetingCandidates, (prev) =>
        prev ? { students: uniqueBy([...prev.students, ...more.students], (c) => c.enrollment_id), moreCursor: more.moreCursor } : prev,
      );
    } catch (e) {
      setActionError(describeError(e));
    } finally {
      setLoadingMore(false);
    }
  }, [moreCursor, loadingMore, client]);

  /** 감지 사유로 회의 초안을 만든다. 성공하면 만든 회의를 돌려준다. */
  const startMeeting = useCallback(
    async (reason: CandidateReason): Promise<Meeting | null> => {
      if (starting) return null;
      const id = `${reason.source}:${reason.id}`;
      setStarting(id);
      setActionError(null);
      const key = keys.current.get(id) ?? crypto.randomUUID();
      keys.current.set(id, key);
      try {
        const meeting = await createMeetingFromDetection({ source: reason.source, id: reason.id }, key);
        void client.invalidateQueries({ queryKey: queryKeys.meetingsAll });
        return meeting;
      } catch (e) {
        setActionError(describeError(e));
        return null;
      } finally {
        setStarting(null);
      }
    },
    [starting, client],
  );

  return {
    period, setPeriod, custom, setCustom, grades, setGrades,
    /** 후보를 읽는 중(처음) */
    isPending: candidatesQuery.isPending || meetingsQuery.isPending,
    /** 후보를 처음부터 못 읽은 경우 */
    error: candidatesQuery.data === undefined ? loadError : null,
    /** 후보와 회의 목록을 모두 읽은 뒤(회의 목록은 실패해도 후보만으로 그린다) */
    ready: candidatesQuery.isSuccess && !meetingsQuery.isPending,
    refetch: () => Promise.all([candidatesQuery.refetch(), meetingsQuery.refetch(), statsQuery.refetch()]),
    statsLoading: statsRange !== null && statsQuery.isFetching,
    candidates: candidatesQuery.data?.students ?? NO_CANDIDATES,
    hasMore: moreCursor !== null,
    loadMore,
    loadingMore,
    stats: statsQuery.data ?? null,
    statsError,
    meetings: meetingList,
    /** 학교 전체 확정 회의의 지원 단계별 건수(서버 집계). 없으면 목록에서 센다. */
    finalizedCounts: meetingsQuery.data?.finalized_support_counts,
    meetingsFailed: meetingsQuery.isError,
    starting,
    startError: actionError,
    startMeeting,
  };
}
