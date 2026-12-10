import { Card, CardHeader } from "@/components/ui/Card";
import type { ObservationStats } from "@/lib/api/types";

const CHART_HEIGHT = 92;

const label = (start: string, bucket: "week" | "month") => {
  const [, m, d] = start.split("-");
  return bucket === "month" ? `${Number(m)}월` : `${Number(m)}/${Number(d)}`;
};

/** 기간별 관찰 기록이 있는 학생 수(서버 집계). 마지막 막대를 짙은 초록으로 강조한다. */
export function MonthlyDetections({ stats, failed = false, loading = false }: { stats: ObservationStats | null; failed?: boolean; loading?: boolean }) {
  const points = (stats?.series ?? []).map((p) => ({ key: p.start, label: label(p.start, stats?.period.bucket ?? "month"), value: p.student_count ?? 0 }));
  const max = Math.max(1, ...points.map((p) => p.value));
  return (
    <Card>
      <CardHeader title="월별 관찰 기록이 있는 학생" aside="관찰 기록이 한 건이라도 있는 학생 수 · 검토 후보와 다를 수 있어요" />
      {points.length === 0 ? (
        <p className="px-[18px] pb-6 pt-3 text-[13px] text-muted">{failed ? "관찰 통계를 불러오지 못해 표시할 수 없어요." : loading ? "관찰 통계를 불러오는 중이에요." : "이 기간에 집계할 관찰 기록이 없어요."}</p>
      ) : (
        <div className="px-[18px] pb-5 pt-2">
          <div aria-hidden className="flex items-end justify-around gap-3" style={{ height: CHART_HEIGHT + 20 }}>
            {points.map((p, i) => (
              <div key={p.key} className="flex w-11 flex-col items-center justify-end gap-1">
                <span className="text-xs text-muted">{p.value}</span>
                <div
                  className={`w-full rounded-[6px] ${i === points.length - 1 ? "bg-brand" : "bg-sky"}`}
                  style={{ height: Math.max(4, (p.value / max) * CHART_HEIGHT) }}
                />
              </div>
            ))}
          </div>
          <div aria-hidden className="mt-1.5 flex justify-around gap-3">
            {points.map((p) => (
              <span key={p.key} className="w-11 text-center text-xs text-ink-2">
                {p.label}
              </span>
            ))}
          </div>
          <table className="sr-only">
            <caption>기간별 관찰 기록이 있는 학생 수</caption>
            <tbody>
              {points.map((p) => (
                <tr key={p.key}>
                  <th scope="row">{p.label}</th>
                  <td>{p.value}명</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
