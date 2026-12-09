import type { CrisisAlertMode, DutyCode, SchoolRole, StudentRecordScope, AccountState } from "./types";

export const ACCOUNT_STATE: Record<AccountState, { label: string; tone: "warn" | "brand" | "danger" | "neutral" | "info" }> = {
  PENDING: { label: "활성화 대기", tone: "warn" },
  ACTIVE: { label: "사용 중", tone: "brand" },
  SUSPENDED: { label: "정지", tone: "danger" },
  PENDING_APPROVAL: { label: "승인 대기", tone: "info" },
  REJECTED: { label: "반려", tone: "neutral" },
};

/** expires_in(초)을 "N분"으로. 1분 미만이면 "1분 미만". */
export function expiresText(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return minutes < 1 ? "1분 미만" : minutes >= 60 ? `${Math.floor(minutes / 60)}시간 ${minutes % 60}분` : `${minutes}분`;
}

export const SCHOOL_ROLE_LABEL: Record<SchoolRole, string> = {
  STAFF: "일반 교직원",
  HOMEROOM: "담임",
  SUPPORT_COORDINATOR: "학맞통 담당자",
  SCHOOL_ADMIN: "학교 관리자",
};
export const CRISIS_ALERT_MODE_LABEL: Record<CrisisAlertMode, string> = {
  DEFAULT: "기본 (담당 업무에 맞는 알림만)",
  ALL: "모든 위기 알림 받기",
  NONE: "받지 않기",
};
export const DUTY_LABEL: Record<DutyCode, string> = { HOMEROOM: "담임", COUNSELOR: "전문상담교사", OTHER_STAFF: "그 밖의 교직원", SCHOOL_VIOLENCE: "학교폭력 담당", CHILD_ABUSE: "아동폭력 담당", HEAD_TEACHER: "운영 담당 교사" };
export const RECORD_SCOPE_LABEL: Record<StudentRecordScope, string> = {
  NONE: "열람 불가",
  HOMEROOM: "담당 학년·반",
  SCHOOL: "학교 전체",
};
