import { Card, CardHeader } from "@/components/ui/Card";
import { OBSERVATION_AREAS, type AreaCode } from "@/lib/stats/areas";
import { formatPercent } from "@/lib/stats/aggregate";

/** 영역별 관찰 기록 건수. 막대 길이는 가장 많은 영역을 100%로 하고, 비율은 전체 기록 대비다. */
export function AreaBars({ data, total }: { data: { code: AreaCode; count: number }[]; total: number }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  return (
    <Card>
      <CardHeader title="영역별 관찰 기록" aside={`전체 ${total.toLocaleString("ko-KR")}건`} />
      <ul className="flex flex-col gap-3 px-4 pb-4">
        {OBSERVATION_AREAS.map(({ code, label, strength }) => {
          const count = data.find((d) => d.code === code)?.count ?? 0;
          return (
            <li key={code} className="grid grid-cols-[112px_minmax(0,1fr)_88px] items-center gap-3 text-[13px]">
              <span className="font-semibold text-ink">
                <span className="mr-1.5 font-mono text-xs text-muted">{code}</span>
                {label}
              </span>
              <div className="h-3 overflow-hidden rounded-full bg-chip">
                <div
                  className={`h-full rounded-full ${strength ? "bg-lime" : "bg-blue"}`}
                  style={{ width: `${(count / max) * 100}%` }}
                />
              </div>
              <span className="text-right tabular-nums text-ink-2">
                <b className="text-ink">{count.toLocaleString("ko-KR")}건</b>
                <span className="ml-1.5 text-muted">{formatPercent(total ? count / total : null)}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
