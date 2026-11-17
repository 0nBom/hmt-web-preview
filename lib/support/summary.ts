import type { Tier } from "./types";

export type PeriodId = "month" | "lastMonth" | "semester";
export const PERIODS: { id: PeriodId; label: string }[] = [
  { id: "month", label: "이번 달" },
  { id: "lastMonth", label: "지난 달" },
  { id: "semester", label: "이번 학기" },
];

export type GradeFilter = "all" | 1 | 2 | 3;

export const MONTHS = [6, 7, 8, 9, 10, 11];

type GradeSummary = {
  /** 6~11월 새로 감지된 학생 수 */
  monthly: number[];
  waiting: number;
  supporting: number;
  /** 6~11월 위기 알림 건수 */
  crisis: number[];
  areas: Record<"L" | "E" | "B" | "H" | "F", number>;
  tiers: Record<Tier, number>;
};

/** 학년별 감지 통계 모의 데이터(집계값). 교직원별 입력 건수는 두지 않는다. */
export const SUMMARY: Record<1 | 2 | 3, GradeSummary> = {
  1: {
    monthly: [6, 4, 2, 9, 13, 12],
    waiting: 2,
    supporting: 5,
    crisis: [0, 0, 0, 0, 1, 1],
    areas: { L: 11, E: 17, B: 15, H: 7, F: 4 },
    tiers: { 1: 96, 2: 29, 3: 10 },
  },
  2: {
    monthly: [8, 6, 4, 11, 16, 13],
    waiting: 3,
    supporting: 5,
    crisis: [0, 0, 0, 1, 0, 0],
    areas: { L: 14, E: 23, B: 14, H: 11, F: 6 },
    tiers: { 1: 96, 2: 33, 3: 12 },
  },
  3: {
    monthly: [6, 4, 3, 12, 17, 13],
    waiting: 3,
    supporting: 4,
    crisis: [0, 0, 1, 0, 0, 0],
    areas: { L: 21, E: 20, B: 10, H: 14, F: 5 },
    tiers: { 1: 84, 2: 26, 3: 8 },
  },
};

const grades = (g: GradeFilter): (1 | 2 | 3)[] => (g === "all" ? [1, 2, 3] : [g]);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export type SummaryView = {
  monthly: number[];
  /** 막대를 강조할 달(MONTHS의 인덱스) */
  highlight: number[];
  detected: number;
  waiting: number;
  supporting: number;
  crisis: number;
  periodLabel: string;
  areas: { code: "L" | "E" | "B" | "H" | "F"; count: number }[];
  tiers: Record<Tier, number>;
};

/** 학년·기간 필터를 적용한 값. 영역별·지원 단계 분포는 기간과 상관없는 현재 값이다. */
export function summarizeDetections(grade: GradeFilter, period: PeriodId): SummaryView {
  const rows = grades(grade).map((g) => SUMMARY[g]);
  const monthly = MONTHS.map((_, i) => sum(rows.map((r) => r.monthly[i])));
  const crisisByMonth = MONTHS.map((_, i) => sum(rows.map((r) => r.crisis[i])));
  const last = MONTHS.length - 1;
  const idx = period === "month" ? [last] : period === "lastMonth" ? [last - 1] : [last - 2, last - 1, last];
  return {
    monthly,
    highlight: idx,
    detected: sum(idx.map((i) => monthly[i])),
    waiting: sum(rows.map((r) => r.waiting)),
    supporting: sum(rows.map((r) => r.supporting)),
    crisis: sum(idx.map((i) => crisisByMonth[i])),
    periodLabel: PERIODS.find((p) => p.id === period)?.label ?? "",
    areas: (["L", "E", "B", "H", "F"] as const).map((code) => ({ code, count: sum(rows.map((r) => r.areas[code])) })),
    tiers: {
      1: sum(rows.map((r) => r.tiers[1])),
      2: sum(rows.map((r) => r.tiers[2])),
      3: sum(rows.map((r) => r.tiers[3])),
    },
  };
}
