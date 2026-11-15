"use client";

import { useMemo, useState } from "react";
import { SchoolBadge } from "@/components/iam/SchoolBadge";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { useObservationStats } from "@/hooks/useObservationStats";
import { formatPercent, summarize, type StatsFilter } from "@/lib/stats/aggregate";
import { AreaBars } from "./AreaBars";
import { CrisisSummary } from "./CrisisSummary";
import { GradeAreaTable } from "./GradeAreaTable";
import { MonthlyChart } from "./MonthlyChart";
import { StatsFilterBar } from "./StatsFilterBar";
import { TierBar } from "./TierBar";

const count = (n: number, unit: string) => `${n.toLocaleString("ko-KR")}${unit}`;

export function StatsView() {
  const { status, context, stats, error, reload } = useObservationStats();
  const [filter, setFilter] = useState<StatsFilter>({ term: "year", grade: "all" });
  const view = useMemo(() => (stats ? summarize(stats, filter) : null), [stats, filter]);

  const lastMonth = stats?.months[stats.months.length - 1];

  return (
    <>
      <PageHeader
        title="관찰 통계"
        description={
          stats && lastMonth
            ? `${stats.school_year}학년도 · ${lastMonth}월 현재 우리 학교의 관찰 기록을 집계했어요.`
            : "우리 학교의 관찰 기록을 집계해서 보여 줘요."
        }
        aside={<SchoolBadge context={context} />}
      />
      <Notice>
        집계한 숫자만 보여요. 어떤 학생·학급의 기록인지, 어떤 교직원이 입력했는지는 어디서도 볼 수 없고, 관찰 건수는 업무
        평가에 쓰지 않아요. 지금 보이는 숫자는 개발용 모의 데이터예요.
      </Notice>

      {status === "error" && error ? (
        <div className="space-y-3">
          <Notice tone="error" title={error.title}>{error.message}</Notice>
          <Button onClick={reload}>다시 시도</Button>
        </div>
      ) : null}

      {status === "loading" ? (
        <p role="status" className="py-16 text-center text-sm text-muted">
          관찰 통계를 불러오는 중이에요…
        </p>
      ) : null}

      {status === "ready" && view ? (
        <>
          <StatsFilterBar value={filter} onChange={setFilter} />

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="관찰 기록" value={count(view.total, "건")} />
            <StatCard
              label="관찰된 학생"
              value={`${count(view.observed, "명")} · ${formatPercent(view.observedShare)}`}
              tone="brand"
            />
            <StatCard label="강점 기록 비율" value={formatPercent(view.strengthShare)} tone="lime" />
            <StatCard
              label={filter.grade === "all" ? "위기 알림" : "위기 알림 (학교 전체)"}
              value={count(view.crisis.total, "건")}
              tone={view.crisis.total > 0 ? "danger" : "ink"}
            />
          </div>

          {view.total === 0 ? (
            <Notice tone="warn">이 조건에 해당하는 관찰 기록이 아직 없어요.</Notice>
          ) : (
            <div className="grid items-start gap-5 lg:grid-cols-2">
              <MonthlyChart data={view.monthly} />
              <AreaBars data={view.byArea} total={view.total} />
            </div>
          )}

          <GradeAreaTable rows={view.gradeArea} />

          <div className="grid items-start gap-5 lg:grid-cols-2">
            <TierBar tiers={view.tiers} total={view.tierTotal} />
            <CrisisSummary crisis={view.crisis} schoolWide={filter.grade !== "all"} />
          </div>
        </>
      ) : null}
    </>
  );
}
