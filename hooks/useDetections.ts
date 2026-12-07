"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createMeetingFromDetection, getMeetingCandidates, getMeetings, getSchoolObservationStats } from "@/lib/api/endpoints";
import { describeError, type DescribedError } from "@/lib/api/errors";
import type { CandidateReason, Meeting, MeetingCandidate, MeetingSummary, ObservationStats } from "@/lib/api/types";
import { uniqueBy } from "@/lib/api/uniqueBy";
import { periodRange, type PeriodId } from "@/lib/support/derive";

type Status = "loading" | "ready" | "error";
const MAX_PAGES = 20;

/**
 * 감지 학생 통계 화면 데이터(학교 관리자): 회의 후보(감지 학생)·기간별 관찰 통계·회의 목록을 불러온다.
 * 통계와 회의 목록은 못 읽어도 후보만으로 화면을 그린다.
 */
export function useDetections() {
  const [period, setPeriod] = useState<PeriodId>("month");
  const [grade, setGrade] = useState<number | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<DescribedError | null>(null);
  const [candidates, setCandidates] = useState<MeetingCandidate[]>([]);
  const [stats, setStats] = useState<ObservationStats | null>(null);
  /** 페이지 상한에 걸려 다 읽지 못했을 때 남은 쪽의 커서. null이면 끝까지 읽은 것. */
  const [moreCursor, setMoreCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [statsError, setStatsError] = useState<DescribedError | null>(null);
  const [meetings, setMeetings] = useState<MeetingSummary[]>([]);
  /** 회의 목록을 읽지 못했는지. 실패를 0건으로 보이지 않게 따로 둔다. */
  const [meetingsFailed, setMeetingsFailed] = useState(false);
  const [starting, setStarting] = useState<string | null>(null);
  const [startError, setStartError] = useState<DescribedError | null>(null);
  const seq = useRef(0);
  // 같은 감지 사유로 다시 눌러도 회의가 하나만 생기도록, 사유마다 멱등 키를 하나씩 쓴다.
  const keys = useRef(new Map<string, string>());

  const load = useCallback(async () => {
    const n = ++seq.current;
    setStatus("loading");
    setError(null);
    const range = periodRange(period, new Date());
    try {
      const all: MeetingCandidate[] = [];
      let after: string | null = null;
      const [statsResult, meetingsResult, first] = await Promise.all([
        getSchoolObservationStats({ ...range, bucket: "month", grade }).then(
          (value) => ({ value, error: null as DescribedError | null }),
          (e: unknown) => ({ value: null, error: describeError(e) }),
        ),
        getMeetings().then((m) => ({ list: m.meetings, failed: false }), () => ({ list: [] as MeetingSummary[], failed: true })),
        getMeetingCandidates(null),
      ]);
      all.push(...first.students);
      after = first.next_cursor;
      for (let i = 1; after && i < MAX_PAGES; i += 1) {
        const page = await getMeetingCandidates(after);
        all.push(...page.students);
        after = page.next_cursor === after ? null : page.next_cursor;
      }
      if (n !== seq.current) return;
      setCandidates(uniqueBy(all, (c) => c.enrollment_id));
      setMoreCursor(after);
      setStats(statsResult.value);
      setStatsError(statsResult.error);
      setMeetings(uniqueBy(meetingsResult.list, (m) => m.id));
      setMeetingsFailed(meetingsResult.failed);
      setStatus("ready");
    } catch (e) {
      if (n !== seq.current) return;
      setStatus("error");
      setError(describeError(e));
    }
  }, [period, grade]);

  useEffect(() => {
    // 마운트·기간·학년이 바뀔 때 불러온다.
    const t = setTimeout(load, 0);
    return () => {
      clearTimeout(t);
      seq.current += 1;
    };
  }, [load]);

  /** 상한 때문에 남은 후보를 이어서 불러온다. */
  const loadMore = useCallback(async () => {
    if (!moreCursor || loadingMore) return;
    const n = seq.current;
    setLoadingMore(true);
    try {
      const more: MeetingCandidate[] = [];
      let after: string | null = moreCursor;
      for (let i = 0; after && i < MAX_PAGES; i += 1) {
        const page = await getMeetingCandidates(after);
        more.push(...page.students);
        after = page.next_cursor === after ? null : page.next_cursor;
      }
      if (n !== seq.current) return;
      setCandidates((prev) => uniqueBy([...prev, ...more], (c) => c.enrollment_id));
      setMoreCursor(after);
    } catch (e) {
      if (n === seq.current) setStartError(describeError(e));
    } finally {
      setLoadingMore(false);
    }
  }, [moreCursor, loadingMore]);

  /** 감지 사유로 회의 초안을 만든다. 성공하면 만든 회의를 돌려준다. */
  const startMeeting = useCallback(
    async (reason: CandidateReason): Promise<Meeting | null> => {
      if (starting) return null;
      const id = `${reason.source}:${reason.id}`;
      setStarting(id);
      setStartError(null);
      const key = keys.current.get(id) ?? crypto.randomUUID();
      keys.current.set(id, key);
      try {
        return await createMeetingFromDetection({ source: reason.source, id: reason.id }, key);
      } catch (e) {
        setStartError(describeError(e));
        return null;
      } finally {
        setStarting(null);
      }
    },
    [starting],
  );

  return {
    period, setPeriod, grade, setGrade, status, error, reload: load,
    candidates, hasMore: moreCursor !== null, loadMore, loadingMore, stats, statsError, meetings, meetingsFailed, starting, startError, startMeeting,
  };
}
