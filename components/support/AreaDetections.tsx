import { Card, CardHeader } from "@/components/ui/Card";
import type { SupportLevel } from "@/lib/api/types";
import { AREA_SHORT, SUPPORT_LEVEL_LABEL, type Area } from "@/lib/support/derive";

const SEGMENTS = [
  { level: "UNIVERSAL", color: "bg-sky" },
  { level: "MONITOR", color: "bg-lime-badge-ink" },
  { level: "TARGETED", color: "bg-amber" },
  { level: "INTENSIVE", color: "bg-crimson" },
] as const;

/** 영역별 관찰 건수(서버 집계)와 확정된 회의의 지원 단계 분포(현재 기준) */
export function AreaDetections({ areas, levels, levelsUnavailable = false }: { areas: { code: Area; count: number }[]; levels: Record<SupportLevel, number>; levelsUnavailable?: boolean }) {
  const max = Math.max(1, ...areas.map((a) => a.count));
  const total = SEGMENTS.reduce((n, s) => n + levels[s.level], 0);
  const summary = SEGMENTS.map((s) => `${SUPPORT_LEVEL_LABEL[s.level]} ${levels[s.level]}건`).join(", ");
  return (
    <Card>
      <CardHeader title="영역별 감지" aside="기록 건수" />
      <ul className="flex flex-col gap-[10px] px-[18px]">
        {areas.map(({ code, count }) => (
          <li key={code} className="grid grid-cols-[66px_minmax(0,1fr)_28px] items-center gap-3 text-[13px]">
            <span className="text-ink-2">{AREA_SHORT[code]}</span>
            <div className="h-3 overflow-hidden rounded-full bg-chip">
              <div className="h-full rounded-full bg-blue" style={{ width: `${(count / max) * 82}%` }} />
            </div>
            <b className="text-right font-semibold tabular-nums text-ink">{count}</b>
          </li>
        ))}
      </ul>
      <div className="mx-[18px] mt-4 border-t border-line-soft pb-4 pt-2">
        <p className="text-[13px] text-ink-2">지원 단계 분포 (확정된 회의)</p>
        {levelsUnavailable ? (
          <p className="mt-2 text-xs text-muted">회의 목록을 불러오지 못해 표시할 수 없어요.</p>
        ) : (
          <>
            <div role="img" aria-label={summary} className="mt-2 flex h-3.5 overflow-hidden rounded-full bg-chip">
              {SEGMENTS.map((s) => (
                <div key={s.level} className={s.color} style={{ width: `${total ? (levels[s.level] / total) * 100 : 0}%` }} />
              ))}
            </div>
            <p className="mt-1.5 flex flex-wrap gap-x-4 text-xs text-muted">
              {SEGMENTS.map((s) => (
                <span key={s.level}>
                  {SUPPORT_LEVEL_LABEL[s.level]} {levels[s.level]}
                </span>
              ))}
            </p>
          </>
        )}
      </div>
    </Card>
  );
}
