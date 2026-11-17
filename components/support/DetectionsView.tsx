"use client";

import { useMemo, useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { SEED_MEETINGS, statusOf } from "@/lib/support/meetings";
import { useSupportStore } from "@/lib/support/store";
import { STUDENTS } from "@/lib/support/students";
import { PERIODS, summarizeDetections, type GradeFilter, type PeriodId } from "@/lib/support/summary";
import { AreaDetections } from "./AreaDetections";
import { CrisisBanner } from "./CrisisBanner";
import { DetectedStudentTable } from "./DetectedStudentTable";
import { MonthlyDetections } from "./MonthlyDetections";
import { StudentPanel } from "./StudentPanel";

const selectClass =
  "h-[38px] rounded-[10px] border border-line bg-surface px-2.5 text-[13px] text-ink focus-visible:outline-2 focus-visible:outline-brand";

export function DetectionsView() {
  const [grade, setGrade] = useState<GradeFilter>("all");
  const [period, setPeriod] = useState<PeriodId>("month");
  const [picked, setPicked] = useState<string | null>("kim");
  const meetings = useSupportStore((s) => s.meetings);

  const students = useMemo(() => STUDENTS.filter((s) => grade === "all" || s.grade === grade), [grade]);
  const selected = students.find((s) => s.id === picked) ?? students[0] ?? null;
  const view = useMemo(() => summarizeDetections(grade, period), [grade, period]);

  // 회의를 마치거나 일정이 바뀌어 상태가 달라진 학생만큼 카드 숫자를 맞춘다.
  const adjust = useMemo(() => {
    let waiting = 0;
    let supporting = 0;
    for (const s of students) {
      const before = statusOf(s, SEED_MEETINGS[s.id]).kind;
      const now = statusOf(s, meetings[s.id]).kind;
      waiting += (now === "waiting" ? 1 : 0) - (before === "waiting" ? 1 : 0);
      supporting += (now === "supporting" ? 1 : 0) - (before === "supporting" ? 1 : 0);
    }
    return { waiting, supporting };
  }, [students, meetings]);

  const crisisStudent = STUDENTS.find((s) => s.crisis && meetings[s.id].phase !== "done") ?? null;
  const showCrisis = crisisStudent && (grade === "all" || crisisStudent.grade === grade);

  return (
    <>
      <PageHeader
        title="감지 학생 통계"
        description="교차 감지와 위기 알림으로 올라온 학생을 한눈에 보고, 회의가 필요한 학생을 바로 사례회의로 넘겨요."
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
            <label htmlFor="grade" className="ml-2">
              학년
            </label>
            <select
              id="grade"
              className={selectClass}
              value={grade}
              onChange={(e) => setGrade(e.target.value === "all" ? "all" : (Number(e.target.value) as GradeFilter))}
            >
              <option value="all">전체</option>
              {[1, 2, 3].map((g) => (
                <option key={g} value={g}>
                  {g}학년
                </option>
              ))}
            </select>
          </div>
        }
      />

      {showCrisis ? <CrisisBanner student={crisisStudent} /> : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="감지 학생" value={`${view.detected}명`} />
        <StatCard label="회의 대기" value={`${Math.max(0, view.waiting + adjust.waiting)}명`} tone="danger" />
        <StatCard label="지원 중 (선별·집중)" value={`${Math.max(0, view.supporting + adjust.supporting)}명`} tone="warn" />
        <StatCard label={`${view.periodLabel} 위기 알림`} value={`${view.crisis}건`} tone="danger" />
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.32fr)_minmax(0,1fr)]">
        <MonthlyDetections monthly={view.monthly} highlight={view.highlight} />
        <AreaDetections areas={view.areas} tiers={view.tiers} />
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_425px]">
        <DetectedStudentTable students={students} selectedId={selected?.id ?? null} onSelect={setPicked} />
        <StudentPanel student={selected} />
      </div>
    </>
  );
}
