import { DUTY_LABEL } from "@/lib/api/labels";
import type { DutyCode, MeetingParticipant } from "@/lib/api/types";

/** 직무·담임 반 표시 조각: 학교 관리자, "2학년 3반 담임", 그 밖의 담당 직무(일반 교직원 직무는 생략). */
export function participantTags(p: MeetingParticipant): string[] {
  const tags: string[] = [];
  if (p.is_school_admin) tags.push("학교 관리자");
  const homeroom = p.duty_codes.includes("HOMEROOM");
  if (homeroom) tags.push(p.grade != null && p.class_no != null ? `${p.grade}학년 ${p.class_no}반 담임` : "담임");
  for (const code of p.duty_codes) {
    if (code === "HOMEROOM" || code === "OTHER_STAFF" || code === "HEAD_TEACHER") continue;
    tags.push(DUTY_LABEL[code as DutyCode] ?? code);
  }
  return tags;
}

/** "김지원 · 2학년 3반 담임". 동명이인을 직무와 담임 반으로 구분한다. */
export function participantLabel(p: MeetingParticipant): string {
  const tags = participantTags(p);
  return tags.length ? `${p.display_name} · ${tags.join(" · ")}` : p.display_name;
}
