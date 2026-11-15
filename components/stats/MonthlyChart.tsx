import { Card, CardHeader } from "@/components/ui/Card";
import type { MonthPoint } from "@/lib/stats/aggregate";

const CHART_HEIGHT = 176;

/**
 * 월별 관찰 기록 건수 막대. 파랑은 어려움·관심 기록, 연두는 강점 기록이고 위로 쌓는다.
 * 막대만으로는 값을 읽기 어려워 건수를 숫자로 함께 적고, 스크린리더에는 표로 읽어 준다.
 */
export function MonthlyChart({ data }: { data: MonthPoint[] }) {
  const max = Math.max(1, ...data.map((d) => d.concern + d.strength));
  return (
    <Card>
      <CardHeader
        title="월별 관찰 기록"
        aside={
          <span className="flex items-center gap-3">
            <Legend color="bg-blue" label="어려움·관심" />
            <Legend color="bg-lime" label="강점" />
          </span>
        }
      />
      <div className="px-4 pb-4">
        <div aria-hidden className="flex items-end gap-2 border-b border-line" style={{ height: CHART_HEIGHT + 20 }}>
          {data.map((d) => {
            const total = d.concern + d.strength;
            return (
              <div key={d.month} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1">
                <span className="text-xs font-semibold text-ink-2">{total}</span>
                <div className="flex w-full max-w-[44px] flex-col-reverse overflow-hidden rounded-t-[6px]" style={{ height: (total / max) * CHART_HEIGHT }}>
                  <div className="bg-blue" style={{ height: `${total ? (d.concern / total) * 100 : 0}%` }} />
                  <div className="bg-lime" style={{ height: `${total ? (d.strength / total) * 100 : 0}%` }} />
                </div>
              </div>
            );
          })}
        </div>
        <div aria-hidden className="mt-1.5 flex gap-2">
          {data.map((d) => (
            <span key={d.month} className="min-w-0 flex-1 text-center text-xs text-muted">
              {d.month}월
            </span>
          ))}
        </div>
        <table className="sr-only">
          <caption>월별 관찰 기록 건수</caption>
          <thead>
            <tr>
              <th scope="col">월</th>
              <th scope="col">어려움·관심</th>
              <th scope="col">강점</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.month}>
                <th scope="row">{d.month}월</th>
                <td>{d.concern}건</td>
                <td>{d.strength}건</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className={`size-2.5 rounded-[3px] ${color}`} />
      {label}
    </span>
  );
}
