import {
  CONCERN_AREAS,
  CRISIS_CATEGORIES,
  GRADES,
  OBSERVATION_AREAS,
  termOfMonth,
  type AreaCode,
  type CrisisCategory,
  type Grade,
  type SupportTier,
  type TermFilter,
} from "./areas";
import type { ObservationStats } from "./types";

export type StatsFilter = { term: TermFilter; grade: Grade | "all" };

const inTerm = (month: number, term: TermFilter) => term === "year" || termOfMonth(month) === term;
const inGrade = (grade: Grade, filter: Grade | "all") => filter === "all" || grade === filter;

export type MonthPoint = { month: number; concern: number; strength: number };

export type StatsView = {
  total: number;
  concern: number;
  strength: number;
  /** 강점 기록이 전체 기록에서 차지하는 비율(0~1). 기록이 없으면 null */
  strengthShare: number | null;
  enrolled: number;
  observed: number;
  /** 재학생 중 관찰된 학생 비율(0~1). 재학생이 없으면 null */
  observedShare: number | null;
  monthly: MonthPoint[];
  byArea: { code: AreaCode; count: number }[];
  /** 학년(행) × 영역(열) 건수 */
  gradeArea: { grade: Grade; counts: Record<AreaCode, number>; total: number }[];
  tiers: { tier: SupportTier; count: number }[];
  tierTotal: number;
  crisis: {
    total: number;
    avgConfirmMinutes: number | null;
    byCategory: { id: CrisisCategory; count: number }[];
  };
};

const emptyCounts = (): Record<AreaCode, number> => ({ L: 0, E: 0, B: 0, H: 0, F: 0, S: 0 });

/** 기간·학년 필터를 적용해 화면에 그릴 값들을 집계한다. 지원 단계는 필터의 기간과 상관없이 현재 값이다. */
export function summarize(stats: ObservationStats, { term, grade }: StatsFilter): StatsView {
  const rows = stats.records.filter((r) => inTerm(r.month, term) && inGrade(r.grade, grade));

  const byAreaMap = emptyCounts();
  const monthly = new Map<number, MonthPoint>(
    stats.months.filter((m) => inTerm(m, term)).map((month) => [month, { month, concern: 0, strength: 0 }]),
  );
  const gradeMap = new Map<Grade, Record<AreaCode, number>>(GRADES.map((g) => [g, emptyCounts()]));

  for (const r of rows) {
    byAreaMap[r.area] += r.count;
    const point = monthly.get(r.month);
    if (point) {
      if (r.area === "S") point.strength += r.count;
      else point.concern += r.count;
    }
  }
  // 학년별 표는 학년 필터와 상관없이 모든 학년을 보여 주되, 학년을 고르면 그 줄만 남긴다.
  for (const r of stats.records) {
    if (!inTerm(r.month, term)) continue;
    const counts = gradeMap.get(r.grade);
    if (counts) counts[r.area] += r.count;
  }

  const concern = CONCERN_AREAS.reduce((sum, code) => sum + byAreaMap[code], 0);
  const strength = byAreaMap.S;
  const total = concern + strength;

  const enrolled = stats.enrolled.filter((e) => inGrade(e.grade, grade)).reduce((s, e) => s + e.count, 0);
  const observed = stats.observed_students
    .filter((o) => inGrade(o.grade, grade))
    .reduce((s, o) => s + (term === "year" ? o.year : o[term]), 0);

  const tierRows = stats.tiers.filter((t) => inGrade(t.grade, grade));
  const tiers = ([1, 2, 3] as const).map((tier) => ({
    tier,
    count: tierRows.filter((t) => t.tier === tier).reduce((s, t) => s + t.count, 0),
  }));

  const crisisRows = stats.crisis.filter((c) => inTerm(c.month, term));
  const crisisTotal = crisisRows.reduce((s, c) => s + c.count, 0);
  const confirmWeighted = crisisRows.reduce((s, c) => s + c.count * c.avg_confirm_minutes, 0);

  return {
    total,
    concern,
    strength,
    strengthShare: total === 0 ? null : strength / total,
    enrolled,
    observed,
    observedShare: enrolled === 0 ? null : observed / enrolled,
    monthly: [...monthly.values()],
    byArea: OBSERVATION_AREAS.map(({ code }) => ({ code, count: byAreaMap[code] })),
    gradeArea: GRADES.filter((g) => inGrade(g, grade)).map((g) => {
      const counts = gradeMap.get(g) ?? emptyCounts();
      return { grade: g, counts, total: Object.values(counts).reduce((s, n) => s + n, 0) };
    }),
    tiers,
    tierTotal: tiers.reduce((s, t) => s + t.count, 0),
    crisis: {
      total: crisisTotal,
      avgConfirmMinutes: crisisTotal === 0 ? null : Math.round(confirmWeighted / crisisTotal),
      byCategory: CRISIS_CATEGORIES.map(({ id }) => ({
        id,
        count: crisisRows.filter((c) => c.category === id).reduce((s, c) => s + c.count, 0),
      })),
    },
  };
}

export const formatPercent = (ratio: number | null) => (ratio === null ? "-" : `${Math.round(ratio * 100)}%`);
