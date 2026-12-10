import type { ObservationStats, StatsCodeCount } from "@/lib/api/types";

type Count = number | null | undefined;
/** 둘 다 값이 없으면 그대로 두고, 하나라도 있으면 없는 쪽을 0으로 보고 더한다. */
const add = (a: Count, b: Count): Count => (a == null && b == null ? a : (a ?? 0) + (b ?? 0));

function mergeCodes(lists: StatsCodeCount[][]): StatsCodeCount[] {
  const map = new Map<string, Count>();
  for (const list of lists) for (const c of list) map.set(c.code, add(map.get(c.code), c.record_count));
  return [...map].map(([code, record_count]) => ({ code, record_count }));
}

/**
 * 학년마다 따로 받은 관찰 통계를 하나로 합친다. 통계 API는 학년을 하나만 받는다.
 * 한 학생은 한 학년에만 속하므로 기록 수와 학생 수 모두 더해도 겹치지 않는다.
 */
export function mergeStats(parts: ObservationStats[]): ObservationStats {
  if (parts.length === 1) return parts[0];
  const [first] = parts;
  const series = new Map<string, { record_count?: Count; student_count?: Count }>();
  for (const p of parts) {
    for (const point of p.series) {
      const prev = series.get(point.start);
      series.set(point.start, { record_count: add(prev?.record_count, point.record_count), student_count: add(prev?.student_count, point.student_count) });
    }
  }
  return {
    period: first.period,
    totals: parts.reduce<ObservationStats["totals"]>((t, p) => ({ record_count: add(t.record_count, p.totals.record_count), student_count: add(t.student_count, p.totals.student_count) }), {}),
    series: [...series].sort(([a], [b]) => a.localeCompare(b)).map(([start, v]) => ({ start, ...v })),
    domains: [...new Set(parts.flatMap((p) => p.domains.map((d) => d.code)))].map((code) => {
      const found = parts.flatMap((p) => p.domains.filter((d) => d.code === code));
      return { code, record_count: found.reduce<Count>((n, d) => add(n, d.record_count), undefined), items: mergeCodes(found.map((d) => d.items)) };
    }),
    strengths: mergeCodes(parts.map((p) => p.strengths)),
    groups: parts.flatMap((p) => p.groups).sort((a, b) => (a.grade ?? 0) - (b.grade ?? 0) || (a.class_no ?? 0) - (b.class_no ?? 0)),
  };
}
