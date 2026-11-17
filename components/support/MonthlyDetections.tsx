import { Card, CardHeader } from "@/components/ui/Card";
import { MONTHS } from "@/lib/support/summary";

const CHART_HEIGHT = 92;

/** 월별 새로 감지된 학생 수. 고른 기간의 달은 짙은 초록으로 강조한다. */
export function MonthlyDetections({ monthly, highlight }: { monthly: number[]; highlight: number[] }) {
  const max = Math.max(1, ...monthly);
  return (
    <Card>
      <CardHeader title="월별 감지 학생" aside="새로 감지된 학생 수" />
      <div className="px-[18px] pb-5 pt-2">
        <div aria-hidden className="flex items-end justify-between gap-3 px-[19px]" style={{ height: CHART_HEIGHT + 20 }}>
          {monthly.map((n, i) => (
            <div key={MONTHS[i]} className="flex w-11 flex-col items-center justify-end gap-1">
              <span className="text-xs text-muted">{n}</span>
              <div
                className={`w-full rounded-[6px] ${highlight.includes(i) ? "bg-brand" : "bg-sky"}`}
                style={{ height: Math.max(4, (n / max) * CHART_HEIGHT) }}
              />
            </div>
          ))}
        </div>
        <div aria-hidden className="mt-1.5 flex justify-between gap-3 px-[19px]">
          {MONTHS.map((m) => (
            <span key={m} className="w-11 text-center text-xs text-ink-2">
              {m}월
            </span>
          ))}
        </div>
        <table className="sr-only">
          <caption>월별 새로 감지된 학생 수</caption>
          <tbody>
            {MONTHS.map((m, i) => (
              <tr key={m}>
                <th scope="row">{m}월</th>
                <td>{monthly[i]}명</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
