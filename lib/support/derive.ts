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
/** 미리 정한 기간 또는 달력으로 직접 정한 기간 */
export type PeriodChoice = PeriodId | "custom";
export const PERIODS: { id: PeriodId; label: string }[] = [
  { id: "month", label: "이번 달" },
  { id: "lastMonth", label: "지난 달" },
  { id: "semester", label: "이번 학기" },
];

/**
 * 고른 기간을 통계 요청의 from·to(YYYY-MM-DD, KST)로 바꾼다. 현재 시각이 필요하니 렌더가 아니라 이펙트·핸들러에서만 부른다.
 * 서버는 `to`를 포함하지 않고(from <= 기록 < to) 1일·월요일·학년도 시작일만 받는다. 그래서 `to`는 항상 다음 경계의 1일이다.
 */
export function periodRange(id: PeriodId, now: Date): { from: string; to: string } {
  const { y, m } = kst(now);
  const first = (yy: number, mm: number) => {
    const t = new Date(Date.UTC(yy, mm - 1, 1));
    return `${t.getUTCFullYear()}-${two(t.getUTCMonth() + 1)}-01`;
  };
  if (id === "month") return { from: first(y, m), to: first(y, m + 1) };
  if (id === "lastMonth") return { from: first(y, m - 1), to: first(y, m) };
  // 학기: 3~8월은 1학기(3/1~9/1), 그 밖은 2학기(9/1~다음 해 3/1)
  if (m >= 3 && m <= 8) return { from: first(y, 3), to: first(y, 9) };
  const startYear = m >= 9 ? y : y - 1;
  return { from: first(startYear, 9), to: first(startYear + 1, 3) };
}

/** 오늘 날짜(YYYY-MM-DD, 한국 시간). 현재 시각이 필요하니 렌더가 아니라 이펙트·핸들러·외부 스토어에서 부른다. */
export const kstToday = (now: Date) => {
  const { y, m, d } = kst(now);
  return `${y}-${two(m)}-${two(d)}`;
};
const YMD = /^\d{4}-\d{2}-\d{2}$/;
const dayNo = (ymd: string) => Date.UTC(+ymd.slice(0, 4), +ymd.slice(5, 7) - 1, +ymd.slice(8, 10)) / 86_400_000;
/** 서버가 받는 통계 기간의 최대 일수(시작일~종료일 모두 포함) */
export const MAX_RANGE_DAYS = 366;

export type CustomRange = { from: string; to: string };
/** 직접 정한 기간(시작일·종료일 모두 포함)이 쓸 수 없으면 안내 문구를, 괜찮으면 null을 돌려준다. */
export function customRangeError({ from, to }: CustomRange, today: string): string | null {
  if (!YMD.test(from) || !YMD.test(to)) return "시작일과 종료일을 모두 골라 주세요.";
  if (from > to) return "시작일이 종료일보다 늦어요.";
  if (to > today) return "종료일은 오늘까지만 고를 수 있어요.";
  if (dayNo(to) - dayNo(from) + 1 > MAX_RANGE_DAYS) return `기간은 최대 ${MAX_RANGE_DAYS}일까지 고를 수 있어요.`;
  return null;
}
/** "직접 설정"을 처음 고를 때 채우는 기간: 이번 달 1일부터 오늘까지 */
export function defaultCustomRange(now: Date): CustomRange {
  const today = kstToday(now);
  return { from: `${today.slice(0, 8)}01`, to: today };
}
/** 화면의 종료일은 그날을 포함하지만 서버의 `to`는 포함하지 않아서 하루를 더해 보낸다. */
export function customQuery({ from, to }: CustomRange): { from: string; to: string } {
  const t = new Date((dayNo(to) + 1) * 86_400_000);
  return { from, to: `${t.getUTCFullYear()}-${two(t.getUTCMonth() + 1)}-${two(t.getUTCDate())}` };
}

/** 올해(1/1~다음 해 1/1) 통계 요청 범위. 교육청 통계의 기본 기간과 같다. */
export function yearRange(now: Date): { from: string; to: string } {
  const { y } = kst(now);
  return { from: `${y}-01-01`, to: `${y + 1}-01-01` };
}

export const CANDIDATE_STATUS = {
  WAITING: { label: "회의 대기", tone: "danger" },
  SCHEDULED: { label: "회의 예정", tone: "warn" },
  IN_SUPPORT: { label: "지원 중", tone: "info" },
} as const;
