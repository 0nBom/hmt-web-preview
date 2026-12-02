import type { AccountState } from "./types";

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
