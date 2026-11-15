import { Card, CardHeader } from "@/components/ui/Card";
import { CRISIS_CATEGORIES } from "@/lib/stats/areas";
import type { StatsView } from "@/lib/stats/aggregate";

/** 위기 알림은 분류별 건수와 확인까지 걸린 평균 시간만 낸다. 어느 학생·학급인지는 학교 관리자에게 보이지 않는다. */
export function CrisisSummary({
  crisis,
  schoolWide = false,
}: {
  crisis: StatsView["crisis"];
  /** 학년을 골라도 위기 알림은 학년으로 나누지 않아 학교 전체 값이다. 그럴 때 머리에 밝힌다. */
  schoolWide?: boolean;
}) {
  const aside = [schoolWide ? "학교 전체(학년 구분 없음)" : null, crisis.avgConfirmMinutes === null ? null : `평균 확인 ${crisis.avgConfirmMinutes}분`]
    .filter(Boolean)
    .join(" · ");
  return (
    <Card>
      <CardHeader title="위기 알림" aside={aside || undefined} />
      <ul className="px-4 pb-3">
        {CRISIS_CATEGORIES.map(({ id, label, codes }) => {
          const count = crisis.byCategory.find((c) => c.id === id)?.count ?? 0;
          return (
            <li key={id} className="flex items-center justify-between gap-3 border-t border-line-soft py-2.5 text-[13px] first:border-t-0">
              <span className="min-w-0">
                <span className="font-semibold text-ink">{label}</span>
                <span className="ml-1.5 font-mono text-xs text-muted">{codes}</span>
              </span>
              <b className={`tabular-nums ${count > 0 ? "text-danger" : "text-muted"}`}>{count}건</b>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
