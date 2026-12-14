import { useSyncExternalStore } from "react";

/**
 * 회의를 확정하면 감지 학생(검토 후보)과 위기 알림 배너가 서버에서 바뀐다.
 * 감지 통계 화면이 떠 있거나 되살아날 때 다시 읽도록, 확정 직후 이 값을 올린다.
 */
let version = 0;
const listeners = new Set<() => void>();

export function markCandidatesStale() {
  version += 1;
  for (const l of listeners) l();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export const useCandidatesVersion = () => useSyncExternalStore(subscribe, () => version, () => 0);
