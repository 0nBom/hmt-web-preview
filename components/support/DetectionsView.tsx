"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { useSupportData } from "@/hooks/useSupportData";
import { PERIODS, summarize, type PeriodId } from "@/lib/support/derive";
import { AreaDetections } from "./AreaDetections";
import { CrisisBanner } from "./CrisisBanner";
import { DetectedStudentTable } from "./DetectedStudentTable";
import { MonthlyDetections } from "./MonthlyDetections";
import { StudentPanel } from "./StudentPanel";

const selectClass =
  "h-[38px] rounded-[10px] border border-line bg-surface px-2.5 text-[13px] text-ink focus-visible:outline-2 focus-visible:outline-brand";

export function DetectionsView() {
  const s = useSupportData();
  const [period, setPeriod] = useState<PeriodId>("month");
  const [picked, setPicked] = useState<string | null>(null);

  const view = useMemo(
    () => summarize(s.detected, s.observations, s.alerts, s.meetings, period),
    [s.detected, s.observations, s.alerts, s.meetings, period],
  );
  const selected = s.detected.find((d) => d.id === picked) ?? s.detected[0] ?? null;
  const crisisStudent = s.detected.find((d) => d.openAlerts.length > 0) ?? null;
  const ready = s.status === "ready";
  const dash = (text: string) => (ready ? text : "-");

  return (
    <>
      <PageHeader
        title="감지 학생 통계"
        description="관찰 기록과 위기 알림으로 올라온 학생을 한눈에 보고, 회의가 필요한 학생을 바로 사례회의로 넘겨요."
        aside={
          <div className="flex items-center gap-2 text-[13px] text-ink-2">
            <label htmlFor="period">기간</label>
            <select id="period" className={selectClass} value={period} onChange={(e) => setPeriod(e.target.value as PeriodId)}>
              {PERIODS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        }
      />

      <Notice title="이 통계의 기준">
        로그인한 계정이 직접 입력한 관찰 기록과 받은 위기 알림만으로 계산해요. 학교 전체 감지 통계는 서버가 아직 제공하지 않아서,
        다른 교직원이 입력한 기록은 여기에 포함되지 않아요.
      </Notice>

      {ready && s.observationsUnavailable ? (
        <Notice tone="warn" title="관찰 기록 목록을 불러오지 못했어요">
          서버가 관찰 기록 조회를 아직 지원하지 않아서, 위기 알림과 사례회의만으로 보여 줘요. 관찰 기록에서 감지된 학생은 빠져 있어요.
        </Notice>
      ) : null}

      {s.status === "error" && s.error ? (
        <div className="space-y-3">
          <Notice tone="error" title={s.error.title}>{s.error.message}</Notice>
          <Button onClick={s.reload}>다시 시도</Button>
        </div>
      ) : null}

      {s.status === "loading" ? (
        <p role="status" className="py-16 text-center text-sm text-muted">
          감지 학생을 불러오는 중이에요…
        </p>
      ) : null}

      {ready ? (
        <>
          {crisisStudent ? <CrisisBanner student={crisisStudent} error={s.ackError} onAcknowledge={s.acknowledge} /> : null}

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label={`${view.periodLabel} 감지 학생`} value={dash(`${view.detected}명`)} />
            <StatCard label="진행 중인 회의" value={dash(`${view.meetings.draft}건`)} tone="warn" />
            <StatCard label="확정한 회의" value={dash(`${view.meetings.finalized}건`)} tone="brand" />
            <StatCard label={`${view.periodLabel} 위기 알림`} value={dash(`${view.crisis}건`)} tone="danger" />
          </div>

          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.32fr)_minmax(0,1fr)]">
            <MonthlyDetections months={view.months} monthly={view.monthly} highlight={view.highlight} />
            <AreaDetections areas={view.areas} levels={view.levels} />
          </div>

          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_425px]">
            <DetectedStudentTable students={s.detected} selectedId={selected?.id ?? null} onSelect={setPicked} />
            <StudentPanel student={selected} />
          </div>
        </>
      ) : null}
    </>
  );
}
