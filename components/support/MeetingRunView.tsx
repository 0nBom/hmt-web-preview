"use client";

import { notFound, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { attendeeText, emptyDecision, TIER_LABEL } from "@/lib/support/meetings";
import { useSupportStore } from "@/lib/support/store";
import { studentById } from "@/lib/support/students";
import type { Decision } from "@/lib/support/types";
import { DecisionForm } from "./DecisionForm";
import { AfterSaveCard, MaterialDigestCard, RecordingCard } from "./MeetingSideCards";
import { useSupportPaths } from "./useSupportPaths";

/** 회의 시작 후 몇 분 지났는지. 시작 시각은 스토어에 있고, 30초마다 다시 계산한다. */
function useElapsedMinutes(startedAt: number | null, running: boolean): number {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!running) return;
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [running]);
  return startedAt && now ? Math.max(0, Math.floor((now - startedAt) / 60_000)) : 0;
}

/** 회의 진행·결정 기록 화면. 저장하면 회의가 끝나고 학생 상태와 회의 목록에 반영된다. */
export function MeetingRunView({ studentId }: { studentId: string }) {
  const router = useRouter();
  const paths = useSupportPaths();
  const student = studentById(studentId);
  const meeting = useSupportStore((s) => s.meetings[studentId]);
  const start = useSupportStore((s) => s.start);
  const finish = useSupportStore((s) => s.finish);
  const [form, setForm] = useState<Decision>(() => meeting?.decision ?? emptyDecision());
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // 목록을 거치지 않고 바로 들어와도 회의를 시작한 것으로 본다.
  const needsStart = meeting?.phase === "draft";
  useEffect(() => {
    if (needsStart) start(studentId);
  }, [needsStart, start, studentId]);

  const done = meeting?.phase === "done";
  const minutes = useElapsedMinutes(meeting?.startedAt ?? null, meeting?.phase === "inProgress");

  if (!student || !meeting) notFound();

  const save = () => {
    const plan = form.plan.filter((r) => r.what.trim());
    if (form.needed) {
      if (!form.tier) return setError("지원 단계를 골라 주세요.");
      if (!form.owner.trim()) return setError("사례 담당자를 적어 주세요.");
      if (plan.length === 0) return setError("지원 계획을 한 줄 이상 적어 주세요.");
    }
    setError(null);
    finish(studentId, {
      ...form,
      tier: form.needed ? form.tier : null,
      owner: form.owner.trim(),
      plan: form.needed ? plan.map((r) => ({ what: r.what.trim(), who: r.who.trim(), until: r.until.trim() })) : [],
    });
    setSaved(true);
  };

  return (
    <>
      <PageHeader
        title={`${student.name} 사례회의`}
        description={`${meeting.when} · ${meeting.place} · 참석 ${attendeeText(meeting, student)}`}
        aside={
          <div className="flex items-center gap-3">
            {done ? (
              <span className="inline-flex h-[30px] items-center rounded-full bg-chip px-3 text-[13px] font-bold text-ink-2">
                회의 종료
              </span>
            ) : (
              <span
                role="status"
                className="inline-flex h-[30px] items-center gap-2 rounded-full bg-danger-soft px-3 text-[13px] font-bold text-danger"
              >
                <span aria-hidden className="size-2 rounded-[4px] bg-crimson" />
                진행 중 · {minutes}분
              </span>
            )}
            <Button onClick={() => router.push(paths.material(studentId))}>회의자료 보기</Button>
          </div>
        }
      />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,720px)_minmax(0,338px)]">
        <DecisionForm
          value={form}
          onChange={(v) => {
            setForm(v);
            setSaved(false);
          }}
        />
        <div className="flex flex-col gap-4">
          <RecordingCard />
          <MaterialDigestCard student={student} />
          <AfterSaveCard />
          {error ? <Notice tone="error">{error}</Notice> : null}
          {saved && meeting.decision ? (
            <Notice tone="success" title="결정을 저장하고 회의를 마쳤어요">
              {meeting.decision.needed && meeting.decision.tier
                ? `${TIER_LABEL[meeting.decision.tier]} 지원으로 기록했어요.`
                : "관찰 유지로 기록했어요."}
            </Notice>
          ) : null}
          <Button variant="primary" className="h-[52px] w-full !rounded-[12px] text-[15px]" onClick={save}>
            회의 종료 · 결정 저장
          </Button>
          {saved ? (
            <div className="flex gap-2">
              <Button className="flex-1" onClick={() => router.push(paths.meetings)}>
                회의 목록
              </Button>
              <Button className="flex-1" onClick={() => router.push(paths.detections)}>
                감지 통계
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </>
  );
}
