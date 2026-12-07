"use client";

import { TriangleAlert } from "lucide-react";
import type { CandidateReason, MeetingCandidate } from "@/lib/api/types";

/** 위기 알림이 감지 사유인 학생을 맨 위에 붉게 알리고, 바로 긴급 사례회의를 연다. */
export function CrisisBanner({
  candidate,
  reason,
  busy,
  onStart,
}: {
  candidate: MeetingCandidate;
  reason: CandidateReason;
  busy: boolean;
  onStart: (reason: CandidateReason) => void;
}) {
  return (
    <div role="alert" className="flex items-center gap-3.5 rounded-[14px] bg-danger px-4 py-3.5 text-white">
      <TriangleAlert aria-hidden className="size-6 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-bold leading-[21px]">
          위기 {reason.label} · {candidate.grade}학년 {candidate.class_no}반 {candidate.display_name}
        </p>
        <p className="text-[13px] leading-[18px] text-danger-soft">
          {candidate.status === "WAITING" ? "긴급 사례회의 필요" : candidate.status === "SCHEDULED" ? "회의가 예정돼 있어요" : "지원 중"}
        </p>
      </div>
      {candidate.status === "WAITING" && !candidate.meeting_id ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => onStart(reason)}
          className="h-10 shrink-0 rounded-[10px] bg-white px-4 text-sm font-bold text-danger hover:bg-danger-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-60"
        >
          {busy ? "만드는 중…" : "긴급 사례회의"}
        </button>
      ) : null}
    </div>
  );
}
