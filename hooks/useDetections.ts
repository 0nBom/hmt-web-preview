"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createMeetingFromDetection, getMeetingCandidates, getMeetings, getSchoolObservationStats } from "@/lib/api/endpoints";
import { describeError, type DescribedError } from "@/lib/api/errors";
import { useCandidatesVersion } from "@/lib/support/stale";
import type { CandidateReason, Meeting, MeetingCandidate, MeetingSummary, ObservationStats } from "@/lib/api/types";
import { uniqueBy } from "@/lib/api/uniqueBy";
import { customQuery, customRangeError, defaultCustomRange, kstToday, periodRange, type CustomRange, type PeriodChoice } from "@/lib/support/derive";
import { mergeStats } from "@/lib/support/mergeStats";

type Status = "loading" | "ready" | "error";
const MAX_PAGES = 20;

/**
 * 감지 학생 통계 화면 데이터(학교 관리자): 회의 후보(감지 학생)·기간별 관찰 통계·회의 목록을 불러온다.
 * 통계와 회의 목록은 못 읽어도 후보만으로 화면을 그린다.
 * 기간·학년은 통계에만 영향을 주므로, 둘을 바꿀 때는 통계만 다시 받고 후보·회의 목록은 다시 받지 않는다.
 * 통계 API는 학년을 하나만 받아서, 학년을 여러 개 고르면 학년마다 동시에 받아 합친다(null은 전체 학년, 한 번만 호출).
 */
export function useDetections() {
  const [period, setPeriodState] = useState<PeriodChoice>("month");
  /** 직접 정한 기간(시작일·종료일 모두 포함). 처음 "직접 설정"을 고르면 이번 달 1일~오늘로 채운다. */
  const [custom, setCustom] = useState<CustomRange | null>(null);
  const [grades, setGradesState] = useState<number[] | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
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
  const [statsReload, setStatsReload] = useState(0);
  const seq = useRef(0);
  const statsSeq = useRef(0);
  // 같은 감지 사유로 다시 눌러도 회의가 하나만 생기도록, 사유마다 멱등 키를 하나씩 쓴다.
  const keys = useRef(new Map<string, string>());

  // quiet이면 화면을 비우지 않고 후보·회의 목록만 조용히 다시 읽는다(회의를 확정한 뒤 등).
  const load = useCallback(async (quiet = false) => {
    const n = ++seq.current;
    if (!quiet) {
      setStatus("loading");
      setError(null);
    }
    try {
      const all: MeetingCandidate[] = [];
      let after: string | null = null;
      const [meetingsResult, first] = await Promise.all([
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
      setMeetings(uniqueBy(meetingsResult.list, (m) => m.id));
      setMeetingsFailed(meetingsResult.failed);
      setStatus("ready");
    } catch (e) {
      if (n !== seq.current) return;
      // 조용한 재조회가 실패하면 보이던 목록을 그대로 둔다.
      if (quiet) return;
      setStatus("error");
      setError(describeError(e));
    }
  }, []);

  // 회의를 확정하면 서버가 후보·위기 알림 사유를 정리한다. 확정할 때마다 오르는 값이 바뀌면 다시 읽는다.
  const staleVersion = useCandidatesVersion();
  const loadedVersion = useRef(staleVersion);
  useEffect(() => {
    // 화면을 열 때 후보·회의 목록을 한 번 불러온다. 이미 떠 있던 화면이 확정 뒤에 되살아나면 조용히 다시 읽는다.
    const quiet = loadedVersion.current !== staleVersion;
    loadedVersion.current = staleVersion;
    const t = setTimeout(() => void load(quiet), 0);
    return () => {
      clearTimeout(t);
      seq.current += 1;
    };
  }, [load, staleVersion]);

  const gradesKey = grades === null ? "all" : grades.join(",");
  const customKey = custom ? `${custom.from}~${custom.to}` : "";
  useEffect(() => {
    // 기간·학년이 바뀔 때마다 통계만 다시 받는다. 받는 동안에는 이전 통계를 그대로 둔다.
    const n = ++statsSeq.current;
    const now = new Date();
    // 직접 정한 기간이 맞지 않으면(오늘 이후·뒤바뀜·366일 초과) 받지 않고 화면의 안내 문구만 보이게 둔다.
    if (period === "custom" && (!custom || customRangeError(custom, kstToday(now)))) {
      const t = setTimeout(() => setStatsLoading(false), 0);
      return () => {
        clearTimeout(t);
        statsSeq.current += 1;
      };
    }
    const range = period === "custom" && custom ? customQuery(custom) : periodRange(period === "custom" ? "month" : period, now);
    const targets: (number | null)[] = grades === null ? [null] : grades;
    const t = setTimeout(() => {
      setStatsLoading(true);
      Promise.all(targets.map((g) => getSchoolObservationStats({ ...range, bucket: "month", grade: g })))
        .then((parts) => {
          if (n !== statsSeq.current) return;
          setStats(mergeStats(parts));
          setStatsError(null);
        })
        .catch((e: unknown) => {
          if (n !== statsSeq.current) return;
          setStats(null);
          setStatsError(describeError(e));
        })
        .finally(() => {
          if (n === statsSeq.current) setStatsLoading(false);
        });
    }, 0);
    return () => {
      clearTimeout(t);
      statsSeq.current += 1;
    };
    // grades 배열 대신 gradesKey로 비교해 같은 선택이면 다시 받지 않는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, customKey, gradesKey, statsReload]);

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
    period, setPeriod, custom, setCustom, grades, setGrades, status, error,
    reload: useCallback(() => { void load(); setStatsReload((n) => n + 1); }, [load]),
    statsLoading,
    candidates, hasMore: moreCursor !== null, loadMore, loadingMore, stats, statsError, meetings, meetingsFailed, starting, startError, startMeeting,
  };
}
