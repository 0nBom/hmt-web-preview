"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { useDetections } from "@/hooks/useDetections";
import { useObservationForm } from "@/hooks/useObservationForm";
import { gradeCountOf } from "@/lib/record/grades";
import type { CandidateReason, SupportLevel } from "@/lib/api/types";
import { AREAS, PERIODS, type PeriodId } from "@/lib/support/derive";
import { AreaDetections } from "./AreaDetections";
import { CriteriaCard } from "./CriteriaCard";
import { GradeFilter } from "./GradeFilter";
import { CrisisBanner } from "./CrisisBanner";
import { DetectedStudentTable } from "./DetectedStudentTable";
import { MonthlyDetections } from "./MonthlyDetections";
import { StudentPanel } from "./StudentPanel";
import { maskName } from "@/lib/support/mask";
import { useSupportPaths } from "./useSupportPaths";
import { ToastOnChange } from "@/components/ui/ToastOnChange";
import { LoadingBlock } from "@/components/ui/Skeleton";

const selectClass =
  "h-[38px] rounded-[10px] border border-line bg-surface px-2.5 text-[13px] text-ink focus-visible:outline-2 focus-visible:outline-brand";

export function DetectionsView() {
  const s = useDetections();
  const { form } = useObservationForm();
  const router = useRouter();
  const paths = useSupportPaths();
  const [picked, setPicked] = useState<string | null>(null);

  const ready = s.status === "ready";
  const dash = (text: string) => (ready ? text : "-");
  // 학년을 고르면 통계뿐 아니라 인원 카드와 학생 목록에도 같은 학년만 보인다. 위기 알림은 학년과 상관없이 위에 보인다.
  // 학생 이름은 가운데를 가려서 보여 준다(학년·반·번호는 그대로).
  const candidates = useMemo(() => s.candidates.map((c) => ({ ...c, display_name: maskName(c.display_name) })), [s.candidates]);
  const list = useMemo(() => (s.grades === null ? candidates : candidates.filter((c) => s.grades?.includes(c.grade))), [candidates, s.grades]);
  // 학교급에 맞춰 초등학교는 1~6학년, 중·고등학교는 1~3학년만 보인다(학교급을 아직 모르면 1~6학년).
  // 이미 고른 학년은 학교급을 늦게 알게 되어도 목록에서 사라지지 않게 남긴다.
  const gradeCount = gradeCountOf(form?.school_level) ?? 6;
  const gradeOptions = useMemo(
    () => [...new Set([...Array.from({ length: gradeCount }, (_, i) => i + 1), ...(s.grades ?? [])])].sort((a, b) => a - b),
    [gradeCount, s.grades],
  );
  const selected = list.find((c) => c.enrollment_id === picked) ?? list[0] ?? null;
  const isCrisis = (r: CandidateReason) => r.source === "CRISIS_ALERT";
  const crisisStudent = candidates.find((c) => c.status === "WAITING" && c.reasons.some(isCrisis)) ?? null;
  const crisisReason = crisisStudent?.reasons.find(isCrisis) ?? null;

  const counts = useMemo(
    () => ({
      waiting: list.filter((c) => c.status === "WAITING").length,
      support: list.filter((c) => c.status === "IN_SUPPORT").length,
      crisis: list.filter((c) => c.reasons.some((r) => r.source === "CRISIS_ALERT")).length,
    }),
    [list],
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
            <span className="ml-2">학년</span>
            <GradeFilter options={gradeOptions} value={s.grades} onChange={(next) => s.setGrades(next, gradeOptions)} />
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
        <LoadingBlock label="감지 학생을 불러오는 중이에요" variant="table" />
      ) : null}
      <ToastOnChange tone="error" value={s.startError} />

      {ready ? (
        <>
          {s.meetingsFailed ? (
            <Notice tone="warn" title="회의 목록을 불러오지 못했어요">
              지원 단계 분포는 회의 목록이 있어야 셀 수 있어서 표시하지 않았어요. 화면을 새로 고쳐 다시 시도해 주세요.
            </Notice>
          ) : null}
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
            <StatCard label="검토 후보 학생" value={dash(`${list.length}명`)} />
            <StatCard label="회의 대기" value={dash(`${counts.waiting}명`)} tone="danger" />
            <StatCard label="지원 중 (선별·집중)" value={dash(`${counts.support}명`)} tone="warn" />
            <StatCard label="위기 알림 학생" value={dash(`${counts.crisis}명`)} tone="danger" />
          </div>

          {paths.detections === "/school/stats" ? <CriteriaCard /> : null}

          <div aria-busy={s.statsLoading} className={`grid items-start gap-5 transition-opacity lg:grid-cols-[minmax(0,1.32fr)_minmax(0,1fr)] ${s.statsLoading ? "opacity-60" : ""}`}>
            <MonthlyDetections stats={s.stats} failed={Boolean(s.statsError)} loading={s.statsLoading} />
            <AreaDetections areas={areas} levels={levels} levelsUnavailable={s.meetingsFailed} />
          </div>

          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_425px]">
            <DetectedStudentTable
              students={list}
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
