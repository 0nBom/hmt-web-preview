import { Card, CardHeader } from "@/components/ui/Card";
import type { SummaryView } from "@/lib/support/derive";

const CHART_HEIGHT = 92;

/** 월별 새로 감지된 학생 수. 고른 기간의 달은 짙은 초록으로 강조한다. */
export function MonthlyDetections({ months, monthly, highlight }: Pick<SummaryView, "months" | "monthly" | "highlight">) {
  const max = Math.max(1, ...monthly);
  return (
    <Card>
      <CardHeader title="월별 감지 학생" aside="새로 감지된 학생 수" />
      {months.length === 0 ? (
        <p className="px-[18px] pb-6 pt-3 text-[13px] text-muted">아직 집계할 관찰 기록이 없어요.</p>
      ) : (
        <div className="px-[18px] pb-5 pt-2">
          <div aria-hidden className="flex items-end justify-between gap-3 px-[19px]" style={{ height: CHART_HEIGHT + 20 }}>
            {monthly.map((n, i) => (
              <div key={months[i].key} className="flex w-11 flex-col items-center justify-end gap-1">
                <span className="text-xs text-muted">{n}</span>
                <div
                  className={`w-full rounded-[6px] ${highlight.includes(i) ? "bg-brand" : "bg-sky"}`}
                  style={{ height: Math.max(4, (n / max) * CHART_HEIGHT) }}
                />
              </div>
            ))}
          </div>
          <div aria-hidden className="mt-1.5 flex justify-between gap-3 px-[19px]">
            {months.map((m) => (
              <span key={m.key} className="w-11 text-center text-xs text-ink-2">
                {m.label}
              </span>
            ))}
          </div>
          <table className="sr-only">
            <caption>월별 새로 감지된 학생 수</caption>
            <tbody>
              {months.map((m, i) => (
                <tr key={m.key}>
                  <th scope="row">{m.label}</th>
                  <td>{monthly[i]}명</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
