import { Card, CardHeader } from "@/components/ui/Card";
import type { SummaryView } from "@/lib/support/summary";

const LABEL = { L: "L 학습", E: "E 정서", B: "B 관계", H: "H 건강", F: "F 가정" } as const;

/** 영역별 감지 학생 수와 지원 단계 분포(현재 기준) */
export function AreaDetections({ areas, tiers }: Pick<SummaryView, "areas" | "tiers">) {
  const max = Math.max(1, ...areas.map((a) => a.count));
  const total = tiers[1] + tiers[2] + tiers[3] || 1;
  return (
    <Card>
      <CardHeader title="영역별 감지" />
      <ul className="flex flex-col gap-[10px] px-[18px]">
        {areas.map(({ code, count }) => (
          <li key={code} className="grid grid-cols-[66px_minmax(0,1fr)_28px] items-center gap-3 text-[13px]">
            <span className="text-ink-2">{LABEL[code]}</span>
            <div className="h-3 overflow-hidden rounded-full bg-chip">
              <div className="h-full rounded-full bg-blue" style={{ width: `${(count / max) * 82}%` }} />
            </div>
            <b className="text-right font-semibold tabular-nums text-ink">{count}</b>
          </li>
        ))}
      </ul>
      <div className="mx-[18px] mt-4 border-t border-line-soft pb-4 pt-2">
        <p className="text-[13px] text-ink-2">지원 단계 분포</p>
        <div
          role="img"
          aria-label={`보편 ${tiers[1]}명, 선별 ${tiers[2]}명, 집중 ${tiers[3]}명`}
          className="mt-2 flex h-3.5 overflow-hidden rounded-full bg-chip"
        >
          <div className="bg-sky" style={{ width: `${(tiers[1] / total) * 100}%` }} />
          <div className="bg-amber" style={{ width: `${(tiers[2] / total) * 100}%` }} />
          <div className="bg-crimson" style={{ width: `${(tiers[3] / total) * 100}%` }} />
        </div>
        <p className="mt-1.5 flex gap-4 text-xs text-muted">
          <span>보편 {tiers[1]}</span>
          <span>선별 {tiers[2]}</span>
          <span>집중 {tiers[3]}</span>
        </p>
      </div>
    </Card>
  );
}
