"use client";

import { create } from "zustand";
import { SEED_MEETINGS } from "./meetings";
import type { Decision, Meeting } from "./types";

type State = {
  meetings: Record<string, Meeting>;
  /** 회의 설정(일시·장소·참석자) 수정 */
  updateSettings: (id: string, patch: Partial<Pick<Meeting, "when" | "place" | "attendees">>) => void;
  /** 참석자 알림을 보내 일정을 확정한다 */
  confirm: (id: string) => void;
  /** 재회의를 요청해 목록에 올린다 */
  request: (id: string) => void;
  /** 회의를 시작한다. 이미 시작했으면 시작 시각은 그대로 둔다 */
  start: (id: string) => void;
  /** 결정을 저장하고 회의를 마친다 */
  finish: (id: string, decision: Decision) => void;
};

const patch = (s: State, id: string, change: Partial<Meeting>): Pick<State, "meetings"> => ({
  meetings: { ...s.meetings, [id]: { ...s.meetings[id], ...change } },
});

/**
 * 사례회의 모의 상태(메모리). 새로고침하면 처음으로 돌아간다.
 * 감지 통계·회의 목록·회의자료·회의 진행 화면이 같은 상태를 본다.
 */
export const useSupportStore = create<State>((set) => ({
  meetings: SEED_MEETINGS,
  updateSettings: (id, change) => set((s) => patch(s, id, change)),
  confirm: (id) => set((s) => patch(s, id, { confirmed: true, requested: true })),
  request: (id) =>
    set((s) => {
      const m = s.meetings[id];
      // 마친 회의에서 다시 요청하면 새 초안으로 시작한다.
      return patch(s, id, m.phase === "done"
        ? { requested: true, confirmed: false, phase: "draft", startedAt: null, decision: null }
        : { requested: true });
    }),
  start: (id) =>
    set((s) => {
      const m = s.meetings[id];
      return patch(s, id, {
        phase: "inProgress",
        requested: true,
        confirmed: true,
        startedAt: m.startedAt ?? Date.now(),
      });
    }),
  finish: (id, decision) => set((s) => patch(s, id, { phase: "done", decision })),
}));
