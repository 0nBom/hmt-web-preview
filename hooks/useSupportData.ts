"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { acknowledgeCrisisAlert, getCrisisAlerts, getMeetings, getObservations, getStudents } from "@/lib/api/endpoints";
import { describeError, type DescribedError } from "@/lib/api/errors";
import { ApiError } from "@/lib/api/http";
import type { CrisisAlert, MeetingSummary, Observation, StudentSummary } from "@/lib/api/types";
import { uniqueBy } from "@/lib/api/uniqueBy";
import { detectStudents } from "@/lib/support/derive";

type Status = "loading" | "ready" | "error";

/**
 * 감지 학생 통계 화면 데이터: 담당 학생·관찰 기록·위기 알림·사례회의를 한 번에 불러와 화면에서 합친다.
 * 학생 이름·기록 원문은 이 훅의 메모리에만 두고 storage·분석에 보내지 않는다.
 */
export function useSupportData() {
  const [status, setStatus] = useState<Status>("loading");
  const [students, setStudents] = useState<StudentSummary[]>([]);
  const [observations, setObservations] = useState<Observation[]>([]);
  const [alerts, setAlerts] = useState<CrisisAlert[]>([]);
  const [meetings, setMeetings] = useState<MeetingSummary[]>([]);
  const [error, setError] = useState<DescribedError | null>(null);
  // 서버가 관찰 기록 목록 조회(GET /api/observations)를 아직 열지 않은 경우(405).
  const [observationsUnavailable, setObservationsUnavailable] = useState(false);
  const [ackError, setAckError] = useState<DescribedError | null>(null);
  const seq = useRef(0);

  const load = useCallback(async () => {
    const id = ++seq.current;
    setStatus("loading");
    setError(null);
    try {
      const [s, o, a, m] = await Promise.all([
        getStudents(),
        // 이 목록만 서버가 지원하지 않아도(405) 나머지 데이터로 화면을 그린다.
        getObservations({ limit: 100 }).then(
          (page) => ({ page, unavailable: false }),
          (e: unknown) => {
            if (e instanceof ApiError && e.status === 405) return { page: { observations: [] as Observation[] }, unavailable: true };
            throw e;
          },
        ),
        getCrisisAlerts({ limit: 100 }),
        getMeetings(),
      ]);
      if (id !== seq.current) return;
      setStudents(uniqueBy(s, (x) => x.id));
      setObservations(uniqueBy(o.page.observations, (x) => x.id));
      setObservationsUnavailable(o.unavailable);
      setAlerts(uniqueBy(a.alerts, (x) => x.id));
      setMeetings(uniqueBy(m.meetings, (x) => x.id));
      setStatus("ready");
    } catch (e) {
      if (id !== seq.current) return;
      setStatus("error");
      setError(describeError(e));
    }
  }, []);

  useEffect(() => {
    // 마운트 직후 한 번 불러온다.
    const t = setTimeout(load, 0);
    return () => {
      clearTimeout(t);
      seq.current += 1;
    };
  }, [load]);

  const detected = useMemo(() => detectStudents(students, observations, alerts), [students, observations, alerts]);

  /** 위기 알림을 확인 처리한다. 성공하면 목록의 그 알림만 확인됨으로 바꾼다. */
  const acknowledge = useCallback(async (alertId: string) => {
    setAckError(null);
    try {
      const result = await acknowledgeCrisisAlert(alertId);
      const at = result?.acknowledged_at ?? new Date().toISOString();
      setAlerts((list) => list.map((a) => (a.id === alertId ? { ...a, acknowledged_at: a.acknowledged_at ?? at } : a)));
    } catch (e) {
      setAckError(describeError(e));
    }
  }, []);

  return { status, error, reload: load, observationsUnavailable, students, observations, alerts, meetings, detected, acknowledge, ackError };
}
