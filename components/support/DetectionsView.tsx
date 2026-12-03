"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { useDetections } from "@/hooks/useDetections";
import type { CandidateReason, SupportLevel } from "@/lib/api/types";
import { AREAS, PERIODS, type PeriodId } from "@/lib/support/derive";
import { AreaDetections } from "./AreaDetections";
import { CrisisBanner } from "./CrisisBanner";
import { DetectedStudentTable } from "./DetectedStudentTable";
import { MonthlyDetections } from "./MonthlyDetections";
import { StudentPanel } from "./StudentPanel";
import { useSupportPaths } from "./useSupportPaths";

const selectClass =
  "h-[38px] rounded-[10px] border border-line bg-surface px-2.5 text-[13px] text-ink focus-visible:outline-2 focus-visible:outline-brand";

export function DetectionsView() {
  const s = useDetections();
  const router = useRouter();
  const paths = useSupportPaths();
  const [picked, setPicked] = useState<string | null>(null);

  const ready = s.status === "ready";
  const dash = (text: string) => (ready ? text : "-");
  const selected = s.candidates.find((c) => c.enrollment_id === picked) ?? s.candidates[0] ?? null;
  const isCrisis = (r: CandidateReason) => r.source === "CRISIS_ALERT";
  const crisisStudent = s.candidates.find((c) => c.status === "WAITING" && c.reasons.some(isCrisis)) ?? null;
  const crisisReason = crisisStudent?.reasons.find(isCrisis) ?? null;

  const counts = useMemo(
    () => ({
      waiting: s.candidates.filter((c) => c.status === "WAITING").length,
      support: s.candidates.filter((c) => c.status === "IN_SUPPORT").length,
      crisis: s.candidates.filter((c) => c.reasons.some((r) => r.source === "CRISIS_ALERT")).length,
    }),
    [s.candidates],
  );
  const areas = useMemo(
    () => AREAS.map((code) => ({ code, count: s.stats?.domains.find((d) => d.code === code)?.record_count ?? 0 })),
    [s.stats],
  );
  const levels = useMemo(() => {
    const result = { NONE: 0, UNIVERSAL: 0, MONITOR: 0, TARGETED: 0, INTENSIVE: 0 } as Record<SupportLevel, number>;
    for (const m of s.meetings) if (m.state === "FINALIZED" && m.support_level) result[m.support_level] += 1;
    return result;
  }, [s.meetings]);

  const startingKey = s.starting;
  const begin = async (reason: CandidateReason) => {
    const made = await s.startMeeting(reason);
    if (made) router.push(paths.meeting(made.id));
  };

  return (
    <>
      <PageHeader
        title="감지 학생 통계"
        description="교차 감지와 위기 알림으로 올라온 학생을 한눈에 보고, 회의가 필요한 학생을 바로 사례회의로 넘겨요."
        aside={
          <div className="flex items-center gap-2 text-[13px] text-ink-2">
            <label htmlFor="period">기간</label>
            <select id="period" className={selectClass} value={s.period} onChange={(e) => s.setPeriod(e.target.value as PeriodId)}>
              {PERIODS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
            <label htmlFor="grade" className="ml-2">학년</label>
            <select id="grade" className={selectClass} value={s.grade ?? ""} onChange={(e) => s.setGrade(e.target.value ? Number(e.target.value) : null)}>
              <option value="">전체</option>
              {[1, 2, 3].map((g) => (
                <option key={g} value={g}>{g}학년</option>
              ))}
            </select>
          </div>
        }
      />

      {s.status === "error" && s.error ? (
        <div className="space-y-3">
          <Notice tone="error" title={s.error.title}>{s.error.message}</Notice>
          <Button onClick={s.reload}>다시 시도</Button>
        </div>
      ) : null}
      {s.status === "loading" ? (
        <p role="status" className="py-16 text-center text-sm text-muted">감지 학생을 불러오는 중이에요…</p>
      ) : null}
      {s.startError ? <Notice tone="error" title={s.startError.title}>{s.startError.message}</Notice> : null}

      {ready ? (
        <>
          {s.statsError ? (
            <Notice tone="warn" title="기간별 관찰 통계를 불러오지 못했어요">
              {s.statsError.message} 감지 학생 목록은 그대로 볼 수 있어요.
            </Notice>
          ) : null}
          {s.hasMore ? (
            <Notice tone="warn" title="감지 학생을 일부만 불러왔어요">
              목록과 집계에 아직 빠진 학생이 있어요. 나머지를 모두 불러온 뒤에 확인해 주세요.
              <Button size="sm" className="ml-3" disabled={s.loadingMore} onClick={() => void s.loadMore()}>
                {s.loadingMore ? "불러오는 중…" : "나머지 불러오기"}
              </Button>
            </Notice>
          ) : null}
          {crisisStudent && crisisReason ? (
            <CrisisBanner
              candidate={crisisStudent}
              reason={crisisReason}
              busy={startingKey === `${crisisReason.source}:${crisisReason.id}`}
              onStart={begin}
            />
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="감지 학생" value={dash(`${s.candidates.length}명`)} />
            <StatCard label="회의 대기" value={dash(`${counts.waiting}명`)} tone="danger" />
            <StatCard label="지원 중 (선별·집중)" value={dash(`${counts.support}명`)} tone="warn" />
            <StatCard label="위기 알림 학생" value={dash(`${counts.crisis}명`)} tone="danger" />
          </div>

          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.32fr)_minmax(0,1fr)]">
            <MonthlyDetections stats={s.stats} />
            <AreaDetections areas={areas} levels={levels} />
          </div>

          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_425px]">
            <DetectedStudentTable
              students={s.candidates}
              selectedId={selected?.enrollment_id ?? null}
              onSelect={setPicked}
              startingKey={startingKey}
              onStart={begin}
            />
            <StudentPanel student={selected} startingKey={startingKey} onStart={begin} />
          </div>
        </>
      ) : null}
    </>
  );
}
