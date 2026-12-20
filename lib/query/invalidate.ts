import type { QueryClient } from "@tanstack/react-query";
import { queryKeys } from "./keys";

/**
 * 회의를 확정하면 서버가 감지 학생(검토 후보)과 위기 알림 사유를 정리하고 회의 목록도 바뀐다.
 * 열려 있는 화면은 바로, 닫힌 화면은 다음에 열 때 다시 읽는다.
 */
export function invalidateAfterMeetingFinalized(client: QueryClient) {
  return Promise.all([
    client.invalidateQueries({ queryKey: queryKeys.meetingCandidates }),
    client.invalidateQueries({ queryKey: queryKeys.meetingsAll }),
    client.invalidateQueries({ queryKey: queryKeys.studentProgressAll }),
  ]);
}

/** 관찰 기록을 새로 남기면 내 기록·학생별 기록·감지 통계와 후보가 바뀐다. */
export function invalidateAfterObservation(client: QueryClient) {
  return Promise.all([
    client.invalidateQueries({ queryKey: queryKeys.myObservations }),
    client.invalidateQueries({ queryKey: queryKeys.studentObservationsAll }),
    client.invalidateQueries({ queryKey: queryKeys.schoolStatsAll }),
    client.invalidateQueries({ queryKey: queryKeys.meetingCandidates }),
  ]);
}

/** 감지 기준을 바꾸면 회의 후보(감지 학생)가 달라진다. */
export function invalidateAfterCriteria(client: QueryClient) {
  return client.invalidateQueries({ queryKey: queryKeys.meetingCandidates });
}

/** 위기 신고를 보내면 감지 학생(후보)·통계와 회의 목록이 달라질 수 있다. */
export function invalidateAfterCrisisAlert(client: QueryClient) {
  return Promise.all([
    client.invalidateQueries({ queryKey: queryKeys.meetingCandidates }),
    client.invalidateQueries({ queryKey: queryKeys.schoolStatsAll }),
    client.invalidateQueries({ queryKey: queryKeys.meetingsAll }),
  ]);
}

/** 소집을 저장·취소하면 대기 후보와 회의 목록이 바뀐다. */
export function invalidateAfterConvocation(client: QueryClient) {
  return Promise.all([
    client.invalidateQueries({ queryKey: queryKeys.meetingsAll }),
    client.invalidateQueries({ queryKey: queryKeys.meetingCandidates }),
  ]);
}
