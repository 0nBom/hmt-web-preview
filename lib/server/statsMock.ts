import { CRISIS_CATEGORIES, GRADES, OBSERVATION_AREAS, type Grade } from "@/lib/stats/areas";
import type { ObservationStats } from "@/lib/stats/types";

/**
 * 관찰 통계 모의 데이터. 학교 코드로 시드를 만들어 같은 학교는 항상 같은 값을 돌려준다.
 * 실제 서버로 바꾸면 이 파일과 app/api/school/stats만 교체한다.
 */
const SCHOOL_YEAR = 2026;
/** 11월 중순이라 3~11월까지 집계 */
const MONTHS = [3, 4, 5, 6, 7, 8, 9, 10, 11];

/** 월별 기록량 가중치: 학기 초는 적고 중간고사·학기 말 무렵에 늘어난다. */
const MONTH_WEIGHT: Record<number, number> = { 3: 0.55, 4: 0.9, 5: 1.05, 6: 1, 7: 0.85, 8: 0.3, 9: 0.95, 10: 1.15, 11: 0.5 };
/** 영역별 기본 건수(학년·월 하나 기준) */
const AREA_BASE = { L: 15, E: 11, B: 12, H: 6, F: 3.5, S: 17 } as const;
/** 학년 보정: 3학년은 학습·정서 기록이 늘고 1학년은 행동·관계가 늘어난다. */
const GRADE_BIAS: Record<Grade, Partial<Record<keyof typeof AREA_BASE, number>>> = {
  1: { B: 1.25, L: 0.9, S: 1.1 },
  2: {},
  3: { L: 1.2, E: 1.3, F: 1.1, B: 0.8 },
};

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32: 시드가 같으면 같은 수열 */
function random(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildObservationStats(schoolCode: string): ObservationStats {
  const rnd = random(hash(schoolCode.toLowerCase()));
  const around = (base: number, spread = 0.18) => base * (1 - spread + rnd() * spread * 2);

  const enrolled = GRADES.map((grade) => ({ grade, count: Math.round(around(118, 0.1)) }));
  const size = new Map(enrolled.map((e) => [e.grade, e.count]));

  const records = GRADES.flatMap((grade) =>
    MONTHS.flatMap((month) =>
      OBSERVATION_AREAS.map(({ code }) => {
        const scale = (size.get(grade) ?? 100) / 118;
        const count = around(AREA_BASE[code] * MONTH_WEIGHT[month] * (GRADE_BIAS[grade][code] ?? 1) * scale, 0.22);
        return { month, grade, area: code, count: Math.max(0, Math.round(count)) };
      }),
    ),
  );

  const observed_students = GRADES.map((grade) => {
    const total = size.get(grade) ?? 0;
    const term1 = Math.round(total * around(0.78, 0.06));
    const term2 = Math.round(total * around(0.66, 0.06));
    // 한 해 동안 한 번이라도 기록된 학생은 어느 학기보다 많고 재학생 수를 넘지 않는다.
    const year = Math.min(total, Math.max(term1, term2) + Math.round(total * around(0.12, 0.3)));
    return { grade, term1, term2, year };
  });

  const tiers = GRADES.flatMap((grade) => {
    const total = size.get(grade) ?? 0;
    const tier3 = Math.round(total * around(0.025, 0.4));
    const tier2 = Math.round(total * around(0.13, 0.25));
    return [
      { grade, tier: 1 as const, count: total - tier2 - tier3 },
      { grade, tier: 2 as const, count: tier2 },
      { grade, tier: 3 as const, count: tier3 },
    ];
  });

  const crisis = MONTHS.flatMap((month) =>
    CRISIS_CATEGORIES.map(({ id }) => {
      const rate = id === "selfharm" ? 0.5 : id === "violence" ? 0.45 : id === "abuse" ? 0.25 : 0.2;
      const count = rnd() < rate * MONTH_WEIGHT[month] + 0.1 ? 1 + Math.floor(rnd() * 2) : 0;
      return { month, category: id, count, avg_confirm_minutes: count ? Math.round(4 + rnd() * 16) : 0 };
    }),
  );

  return { school_year: SCHOOL_YEAR, months: MONTHS, enrolled, records, observed_students, tiers, crisis };
}

