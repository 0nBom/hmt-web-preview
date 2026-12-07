import type { SupportLevel } from "@/lib/api/types";

/** 명세의 관찰 영역. S는 강점이라 영역별 통계에서 뺀다. */
export const AREAS = ["L", "E", "B", "H", "F"] as const;
export type Area = (typeof AREAS)[number];
export const AREA_NAME: Record<string, string> = {
  L: "학습",
  E: "정서·심리",
  B: "행동·관계",
  H: "건강·기본생활",
  F: "가정·환경",
  S: "강점",
};
export const AREA_SHORT: Record<Area, string> = { L: "L 학습", E: "E 정서", B: "B 관계", H: "H 건강", F: "F 가정" };

export const SUPPORT_LEVELS: SupportLevel[] = ["NONE", "UNIVERSAL", "MONITOR", "TARGETED", "INTENSIVE"];
export const SUPPORT_LEVEL_LABEL: Record<SupportLevel, string> = {
  NONE: "지원 없음",
  UNIVERSAL: "보편",
  MONITOR: "관찰",
  TARGETED: "선별",
  INTENSIVE: "집중",
};

/** KST(UTC+9) 기준 날짜 조각. 서버·브라우저 시간대가 달라도 같은 값이 나온다. */
export function kst(iso: string | number | Date) {
  const d = new Date(new Date(iso).getTime() + 9 * 60 * 60 * 1000);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), hh: d.getUTCHours(), mm: d.getUTCMinutes(), wd: d.getUTCDay() };
}
const two = (n: number) => String(n).padStart(2, "0");
const WEEKDAY = ["일", "월", "화", "수", "목", "금", "토"];

export const shortDate = (iso: string) => {
  const { m, d } = kst(iso);
  return Number.isNaN(m) ? "-" : `${m}/${d}`;
};
export const longDate = (iso: string) => {
  const { y, m, d, hh, mm } = kst(iso);
  return Number.isNaN(m) ? iso : `${y}년 ${m}월 ${d}일 ${two(hh)}:${two(mm)}`;
};
/** "11월 12일 (목) 16:00" */
export const whenLabel = (iso: string) => {
  const { m, d, hh, mm, wd } = kst(iso);
  return Number.isNaN(m) ? "-" : `${m}월 ${d}일 (${WEEKDAY[wd]}) ${two(hh)}:${two(mm)}`;
};

/** <input type="datetime-local"> 값(KST)과 ISO 시각을 오간다. */
export const toLocalInput = (iso: string) => {
  const { y, m, d, hh, mm } = kst(iso);
  return Number.isNaN(m) ? "" : `${y}-${two(m)}-${two(d)}T${two(hh)}:${two(mm)}`;
};
export const fromLocalInput = (value: string) => {
  const t = new Date(`${value}:00+09:00`);
  return Number.isNaN(t.getTime()) ? null : t.toISOString();
};

export type PeriodId = "month" | "lastMonth" | "semester";
export const PERIODS: { id: PeriodId; label: string }[] = [
  { id: "month", label: "이번 달" },
  { id: "lastMonth", label: "지난 달" },
  { id: "semester", label: "이번 학기" },
];

/** 고른 기간을 통계 요청의 from·to(YYYY-MM-DD, KST)로 바꾼다. 현재 시각이 필요하니 렌더가 아니라 이펙트·핸들러에서만 부른다. */
export function periodRange(id: PeriodId, now: Date): { from: string; to: string } {
  const range = rawPeriodRange(id, now);
  // 끝 날짜가 오늘보다 뒤면(이번 달·이번 학기) 서버가 422로 거절할 수 있어 오늘로 맞춘다. 날짜 문자열은 사전순이 곧 날짜순이다.
  const { y, m, d } = kst(now);
  const today = `${y}-${two(m)}-${two(d)}`;
  return range.to > today ? { ...range, to: today } : range;
}

function rawPeriodRange(id: PeriodId, now: Date): { from: string; to: string } {
  const { y, m } = kst(now);
  const first = (yy: number, mm: number) => {
    const t = new Date(Date.UTC(yy, mm - 1, 1));
    return `${t.getUTCFullYear()}-${two(t.getUTCMonth() + 1)}-01`;
  };
  const lastDay = (yy: number, mm: number) => {
    const t = new Date(Date.UTC(yy, mm, 0));
    return `${t.getUTCFullYear()}-${two(t.getUTCMonth() + 1)}-${two(t.getUTCDate())}`;
  };
  if (id === "month") return { from: first(y, m), to: lastDay(y, m) };
  if (id === "lastMonth") return { from: first(y, m - 1), to: lastDay(y, m - 1) };
  // 학기: 3~8월은 1학기, 그 밖은 2학기
  const start = m >= 3 && m <= 8 ? 3 : 9;
  const startYear = m >= 3 ? y : y - 1;
  const endMonth = start === 3 ? 8 : 2;
  const endYear = start === 3 ? startYear : startYear + 1;
  return { from: first(startYear, start), to: lastDay(endYear, endMonth) };
}

export const CANDIDATE_STATUS = {
  WAITING: { label: "회의 대기", tone: "danger" },
  SCHEDULED: { label: "회의 예정", tone: "warn" },
  IN_SUPPORT: { label: "지원 중", tone: "info" },
} as const;
