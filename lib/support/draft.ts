"use client";

import { create } from "zustand";

/**
 * 감지 학생 화면에서 "사례회의 만들기"를 눌렀을 때 학생 이름을 회의 만들기 폼으로 넘기는 메모리 상태.
 * 이름을 주소(URL)에 싣지 않으려고 쓰고, 새로고침하면 사라진다(storage 금지).
 */
type State = { studentName: string | null; reason: string | null; set: (name: string, reason: string) => void; clear: () => void };

export const useMeetingDraft = create<State>((set) => ({
  studentName: null,
  reason: null,
  set: (studentName, reason) => set({ studentName, reason }),
  clear: () => set({ studentName: null, reason: null }),
}));
