"use client";

import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { describeError } from "@/lib/api/errors";
import { EDUCATION_PERIODS, useEducationStats, type EducationPeriodChoice } from "@/hooks/useEducationStats";
import { SchoolFilter } from "./SchoolFilter";
import { PeriodFilter } from "@/components/support/PeriodFilter";
import { AREAS, AREA_SHORT } from "@/lib/support/derive";
import { MonthlyDetections } from "@/components/support/MonthlyDetections";
import { LoadingBlock } from "@/components/ui/Skeleton";

export function EducationStatsView() {
  const s = useEducationStats();
  const stats = s.stats.data;
  const ready = !!stats;
  const loadError = s.stats.error ?? s.schoolsQuery.error;
  const described = loadError ? describeError(loadError) : null;
  const areas = AREAS.map((code) => ({ code, count: stats?.domains.find((d) => d.code === code)?.record_count ?? 0 }));
  const maxArea = Math.max(1, ...areas.map((a) => a.count));
  // 학교별 집계만 보인다(학급 단위 묶음은 학교 이름이 없어서 뺀다).
  const schools = (stats?.groups ?? []).filter((g) => g.school_id);
  const dash = (v: number | null | undefined) => (ready ? `${v ?? 0}` : "-");

  return (
    <>
      <PageHeader
        title="관찰 통계"
        description="관할 학교의 관찰 기록을 집계해서 보여 줘요. 학생 개인 정보는 볼 수 없어요."
        aside={
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-ink-2">
            <PeriodFilter id="edu-period" presets={EDUCATION_PERIODS} period={s.period} custom={s.custom} onPeriod={(next) => s.setPeriod(next as EducationPeriodChoice)} onCustom={s.setCustom} />
            <span className="ml-2">학교</span>
            <SchoolFilter schools={s.schools} value={s.schoolIds} onChange={s.setSchoolIds} />
          </div>
        }
      />

      {described ? (
        <div className="space-y-3">
          <Notice tone="error" title={described.title}>{described.message}</Notice>
          <Button onClick={() => void Promise.all([s.stats.refetch(), s.schoolsQuery.refetch()])}>다시 시도</Button>
        </div>
      ) : null}
      {s.stats.isPending ? <LoadingBlock label="관찰 통계를 불러오는 중이에요" variant="list" /> : null}

      {ready && stats ? (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard label="관찰 기록" value={`${dash(stats.totals.record_count)}건`} />
            <StatCard label="기록이 있는 학생" value={`${dash(stats.totals.student_count)}명`} />
            <StatCard label="집계된 학교" value={`${schools.length}곳`} />
          </div>

          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.32fr)_minmax(0,1fr)]">
            <MonthlyDetections stats={stats} />
            <Card>
              <CardHeader title="영역별 관찰" aside="기록 건수" />
              <ul className="flex flex-col gap-[10px] px-[18px] pb-4">
                {areas.map(({ code, count }) => (
                  <li key={code} className="grid grid-cols-[66px_minmax(0,1fr)_36px] items-center gap-3 text-[13px]">
                    <span className="text-ink-2">{AREA_SHORT[code]}</span>
                    <div className="h-3 overflow-hidden rounded-full bg-chip">
                      <div className="h-full rounded-full bg-blue" style={{ width: `${(count / maxArea) * 82}%` }} />
                    </div>
                    <b className="text-right font-semibold tabular-nums text-ink">{count}</b>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <Card className="overflow-hidden">
            <CardHeader title="학교별 관찰 기록" aside={`${schools.length}곳`} />
            {schools.length === 0 ? (
              <p className="px-[18px] pb-5 text-[13px] text-muted">이 기간에 집계할 관찰 기록이 없어요.</p>
            ) : (
              <div className="overflow-auto">
                <table className="w-full min-w-[420px] border-collapse text-[13px]">
                  <thead>
                    <tr className="bg-th text-xs font-semibold text-muted">
                      <th scope="col" className="px-4 py-2.5 text-left">학교</th>
                      <th scope="col" className="px-4 py-2.5 text-right">기록 건수</th>
                      <th scope="col" className="px-4 py-2.5 text-right">학생 수</th>
                    </tr>
                  </thead>
                  <tbody>
                    {schools.map((g) => (
                      <tr key={g.school_id} className="border-t border-line-soft">
                        <th scope="row" className="px-4 py-3 text-left font-semibold text-ink">{g.school_name ?? "-"}</th>
                        <td className="px-4 py-3 text-right tabular-nums">{g.record_count ?? 0}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{g.student_count ?? 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      ) : null}
    </>
  );
}
