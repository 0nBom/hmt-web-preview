"use client";

import { User } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import type { CandidateReason, MeetingCandidate } from "@/lib/api/types";
import { CANDIDATE_STATUS } from "@/lib/support/derive";
import { CandidateAction } from "./CandidateAction";

/** 고른 감지 학생의 사유·강점·회의 상태. 학교 관리자는 관찰 기록 원문을 볼 수 없어서 감지 사유만 보여 줘요. */
export function StudentPanel({
  student,
  startingKey,
  onStart,
}: {
  student: MeetingCandidate | null;
  startingKey: string | null;
  onStart: (reason: CandidateReason) => void;
}) {
  if (!student) {
    return (
      <Card className="p-[18px]">
        <p className="text-[13px] text-muted">왼쪽에서 학생을 고르면 감지 사유가 보여요.</p>
      </Card>
    );
  }
  const status = CANDIDATE_STATUS[student.status];
  const busy = student.reasons.some((r) => startingKey === `${r.source}:${r.id}`);
  return (
    <Card className="p-[18px]">
      <div className="flex items-center gap-3">
        <div aria-hidden className="grid h-14 w-11 shrink-0 place-items-end justify-items-center overflow-hidden rounded-lg bg-app-photo">
          <User className="size-9 translate-y-1 text-dash-line" />
        </div>
        <div className="min-w-0">
          <h2 className="truncate text-lg font-bold leading-[25px] text-ink">{student.display_name}</h2>
          <p className="text-[13px] text-muted">
            {student.grade}학년 {student.class_no}반 {student.student_no}번 · {status.label}
          </p>
        </div>
      </div>

      <section className="mt-5">
        <h3 className="text-sm font-semibold text-ink">감지 사유</h3>
        {student.reasons.length === 0 ? (
          <p className="mt-1.5 text-[13px] text-muted">새로 감지된 사유가 없어요.</p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {student.reasons.map((r) => (
              <li key={`${r.source}-${r.id}`} className="flex items-center gap-2 text-[13px] text-ink">
                <Badge tone={r.source === "CRISIS_ALERT" ? "danger" : "brand"}>{r.source === "CRISIS_ALERT" ? "위기" : "교차 감지"}</Badge>
                {r.label}
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="mt-4 rounded-xl bg-lime-soft px-3 py-3 text-[13px] leading-[21px] text-lime-deep">
        <b>강점</b> · {student.strength_count > 0 ? `강점 기록 ${student.strength_count}건` : "기록된 강점이 없어요"}
      </p>
      <p className="mt-3 text-xs leading-[18px] text-muted">
        학교 관리자는 관찰 기록 원문을 볼 수 없어요. 자세한 내용은 회의자료에서 확인해요.
      </p>

      <div className="mt-5">
        <CandidateAction candidate={student} busy={busy} onStart={onStart} wide />
      </div>
    </Card>
  );
}
