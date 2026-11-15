import { Card, CardHeader } from "@/components/ui/Card";
import { SUPPORT_TIERS, type SupportTier } from "@/lib/stats/areas";
import { formatPercent } from "@/lib/stats/aggregate";

const COLOR: Record<SupportTier, string> = { 1: "bg-brand", 2: "bg-warn", 3: "bg-danger" };

/** 지금 지원 단계별 학생 수. 기간 필터와 상관없이 현재 값이라 카드 머리에 "현재 기준"을 적는다. */
export function TierBar({ tiers, total }: { tiers: { tier: SupportTier; count: number }[]; total: number }) {
  return (
    <Card>
      <CardHeader title="지원 단계별 학생" aside="현재 기준" />
      <div className="px-4 pb-4">
        <div role="img" aria-label={tiers.map((t) => `${t.tier}단계 ${t.count}명`).join(", ")} className="flex h-4 overflow-hidden rounded-full bg-chip">
          {tiers.map((t) => (
            <div key={t.tier} className={COLOR[t.tier]} style={{ width: `${total ? (t.count / total) * 100 : 0}%` }} />
          ))}
        </div>
        <ul className="mt-3 flex flex-col gap-2">
          {SUPPORT_TIERS.map(({ tier, label, description }) => {
            const count = tiers.find((t) => t.tier === tier)?.count ?? 0;
            return (
              <li key={tier} className="flex items-center gap-2 text-[13px]">
                <span aria-hidden className={`size-2.5 shrink-0 rounded-[3px] ${COLOR[tier]}`} />
                <span className="font-semibold text-ink">{label}</span>
                <span className="min-w-0 flex-1 truncate text-muted">{description}</span>
                <span className="tabular-nums text-ink">
                  <b>{count.toLocaleString("ko-KR")}명</b>
                  <span className="ml-1.5 text-muted">{formatPercent(total ? count / total : null)}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}
