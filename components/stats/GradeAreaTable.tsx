import { Card, CardHeader } from "@/components/ui/Card";
import { OBSERVATION_AREAS, type AreaCode, type Grade } from "@/lib/stats/areas";
import type { StatsView } from "@/lib/stats/aggregate";

type Row = StatsView["gradeArea"][number];

/**
 * 학년 × 영역 관찰 기록 건수. 칸 색은 표 안에서 가장 많은 칸을 기준으로 진해지고, 숫자는 항상 함께 적는다.
 * 학급·교직원 단위로는 나누지 않는다(담임별 입력 건수가 드러나지 않게 학년까지만).
 */
export function GradeAreaTable({ rows }: { rows: Row[] }) {
  const max = Math.max(1, ...rows.flatMap((r) => OBSERVATION_AREAS.map((a) => r.counts[a.code])));
  const tint = (code: AreaCode, count: number) => {
    const rgb = code === "S" ? "157,187,46" : "42,115,184";
    return { backgroundColor: `rgba(${rgb},${(count / max) * 0.4})` };
  };
  return (
    <Card className="overflow-hidden">
      <CardHeader title="학년별 영역 분포" aside="건수" />
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="bg-th text-xs font-semibold text-muted">
              <th scope="col" className="px-4 py-2.5 text-left">학년</th>
              {OBSERVATION_AREAS.map((a) => (
                <th key={a.code} scope="col" className="whitespace-nowrap px-3 py-2.5 text-right">
                  <span className="mr-1 font-mono">{a.code}</span>
                  {a.label}
                </th>
              ))}
              <th scope="col" className="px-4 py-2.5 text-right">합계</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.grade} className="border-t border-line-soft">
                <th scope="row" className="whitespace-nowrap px-4 py-3 text-left text-sm font-bold text-ink">
                  {gradeLabel(r.grade)}
                </th>
                {OBSERVATION_AREAS.map((a) => (
                  <td key={a.code} className="px-3 py-3 text-right tabular-nums text-ink" style={tint(a.code, r.counts[a.code])}>
                    {r.counts[a.code].toLocaleString("ko-KR")}
                  </td>
                ))}
                <td className="px-4 py-3 text-right font-bold tabular-nums text-ink">{r.total.toLocaleString("ko-KR")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

const gradeLabel = (grade: Grade) => `${grade}학년`;
