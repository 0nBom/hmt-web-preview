"use client";

import Link from "next/link";
import { MessageSquare, FileText } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { CandidateReason, MeetingCandidate } from "@/lib/api/types";
import { useSupportPaths } from "./useSupportPaths";

const outline =
  "inline-flex h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-[9px] border border-brand bg-surface px-3.5 text-[13px] font-semibold text-brand hover:bg-brand-row focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

/**
 * 감지 학생 한 명에게 할 수 있는 다음 일: 회의 대기면 사례회의를 열고, 예정이면 회의자료를 보고,
 * 지원 중이면 새 감지 사유가 있을 때 재회의를 연다. 회의 초안은 감지 사유로 만든다.
 */
export function CandidateAction({
  candidate,
  busy,
  onStart,
  wide,
}: {
  candidate: MeetingCandidate;
  busy: boolean;
  onStart: (reason: CandidateReason) => void;
  wide?: boolean;
}) {
  const paths = useSupportPaths();
  const reason = candidate.reasons[0];
  const link = candidate.meeting_id ? paths.meeting(candidate.meeting_id) : null;
  const width = wide ? "w-full" : "";

  if (candidate.status === "SCHEDULED" && link) {
    return (
      <Link href={link} className={`${outline} ${width}`}>
        <FileText aria-hidden className="size-[15px]" />
        회의자료 보기
      </Link>
    );
  }
  if (!reason) {
    return link ? (
      <Link href={link} className={`${outline} ${width}`}>
        <FileText aria-hidden className="size-[15px]" />
        회의자료 보기
      </Link>
    ) : (
      <span className="text-xs text-muted">감지 사유 없음</span>
    );
  }
  const again = candidate.status === "IN_SUPPORT";
  return (
    <Button
      variant={again ? "outlineBrand" : "primary"}
      size={wide ? "md" : "sm"}
      className={`${wide ? "h-[46px] text-sm" : "h-[38px]"} gap-1.5 ${width}`}
      disabled={busy}
      onClick={() => onStart(reason)}
    >
      <MessageSquare aria-hidden className="size-[15px]" />
      {busy ? "만드는 중…" : again ? "재회의" : wide ? "사례회의 · 회의자료 만들기" : "사례회의"}
    </Button>
  );
}
