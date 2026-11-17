import type { DetectedStudent, Decision, Meeting, Tier } from "./types";

export const TIER_LABEL: Record<Tier, string> = { 1: "1 보편", 2: "2 선별", 3: "3 집중" };

/** 참석자 후보. 담임은 학생의 학급으로 표시한다. */
export const BASE_ATTENDEES = ["admin", "counselor", "homeroom", "health"] as const;

export function attendeeLabel(id: string, student: DetectedStudent, chip = false): string {
  switch (id) {
    case "admin":
      return chip ? "관리자 (나)" : "관리자";
    case "counselor":
      return "상담교사";
    case "homeroom":
      return `담임 ${student.grade}-${student.classNo}`;
    case "health":
      return "보건 교사";
    default:
      return id;
  }
}

export const attendeeText = (m: Meeting, s: DetectedStudent) =>
  m.attendees.map((id) => attendeeLabel(id, s)).join(", ");

export const SEED_MEETINGS: Record<string, Meeting> = {
  jeong: draft("11월 6일 (금) 08:30", "교감실", ["admin", "counselor", "homeroom"], true, false),
  kim: draft("11월 12일 (목) 16:00", "상담실", ["admin", "counselor", "homeroom"], true, false),
  yun: draft("11월 13일 (금) 15:30", "상담실", ["admin", "counselor", "homeroom"], true, true),
  lee: draft("11월 20일 (금) 16:00", "상담실", ["admin", "counselor", "homeroom"], false, false),
  park: draft("11월 20일 (금) 16:40", "상담실", ["admin", "counselor", "homeroom"], false, false),
};

function draft(when: string, place: string, attendees: string[], requested: boolean, confirmed: boolean): Meeting {
  return { when, place, attendees, requested, confirmed, phase: "draft", startedAt: null, decision: null };
}

export type StudentStatus =
  | { kind: "waiting" }
  | { kind: "scheduled"; date: string }
  | { kind: "supporting"; tier: Tier }
  | { kind: "kept" };

/** "11월 13일 (금) 15:30" → "11/13" */
export const shortDate = (when: string) => {
  const m = /(\d+)월 (\d+)일/.exec(when);
  return m ? `${m[1]}/${m[2]}` : when;
};

/**
 * 학생이 지금 어느 단계인지. 회의를 마쳤으면 그 결정이 먼저이고,
 * 이전에 지원 단계가 정해진 학생은 재회의를 요청하기 전까지 "지원 중"이다.
 */
export function statusOf(student: DetectedStudent, meeting: Meeting): StudentStatus {
  if (meeting.phase === "done" && meeting.decision) {
    return meeting.decision.needed && meeting.decision.tier
      ? { kind: "supporting", tier: meeting.decision.tier }
      : { kind: "kept" };
  }
  if (student.priorTier && !meeting.requested) return { kind: "supporting", tier: student.priorTier };
  if (meeting.confirmed) return { kind: "scheduled", date: shortDate(meeting.when) };
  return { kind: "waiting" };
}

export type MeetingKind = "urgent" | "first" | "again";
export const meetingKind = (s: DetectedStudent): MeetingKind => (s.crisis ? "urgent" : s.priorTier ? "again" : "first");

export const emptyDecision = (student: DetectedStudent): Decision => ({
  needed: true,
  tier: 2,
  owner: "상담교사 [이름]",
  plan: [{ what: "", who: "", until: "" }],
  nextCheck: "",
  memo: "",
});
