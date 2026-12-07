"use client";

import Link from "next/link";
import { useState } from "react";
import { MessageSquare, FileText } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { CandidateReason, MeetingCandidate } from "@/lib/api/types";
import { useSupportPaths } from "./useSupportPaths";

const outline =
  "inline-flex h-[38px] items-center justify-center gap-1.5 whitespace-nowrap rounded-[9px] border border-brand bg-surface px-3.5 text-[13px] font-semibold text-brand hover:bg-brand-row focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

/**
 * 감지 학생 한 명에게 할 수 있는 다음 일.
 * - 이미 초안이 있으면 만들지 않고 회의자료를 연다(조회만).
 * - 확정된 자료는 보기만 기본이고, 다시 회의하려면 "재회의 자료 만들기"를 직접 눌러야 새 초안을 만든다.
 * - 감지 사유가 여러 개면 하나를 고르게 하고, 하나면 그대로 쓴다.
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
  const [pickedId, setPickedId] = useState<string | null>(null);
  const link = candidate.meeting_id ? paths.meeting(candidate.meeting_id) : null;
  const width = wide ? "w-full" : "";
  const finalized = candidate.meeting_state === "FINALIZED";
  const view = (label: string) =>
    link ? (
      <Link href={link} className={`${outline} ${width}`}>
        <FileText aria-hidden className="size-[15px]" />
        {label}
      </Link>
    ) : null;

  // 초안이 있으면(또는 상태를 알 수 없어도 회의가 있고 확정이 아니면) 새로 만들지 않는다.
  if (link && !finalized) return view("회의자료 보기");

  const reason = candidate.reasons.find((r) => r.id === pickedId) ?? candidate.reasons[0];
  if (!reason) return view("기존 자료 보기") ?? <span className="text-xs text-muted">감지 사유 없음</span>;

  const again = finalized;
  return (
    <div className={`flex flex-col gap-1.5 ${wide ? "" : "items-start"}`}>
      {finalized ? view("기존 자료 보기") : null}
      {candidate.reasons.length > 1 ? (
        <select
          aria-label={`${candidate.display_name} 회의 사유 선택`}
          value={reason.id}
          disabled={busy}
          onChange={(e) => setPickedId(e.target.value)}
          className={`h-[34px] rounded-[9px] border border-line bg-surface px-2 text-[13px] text-ink focus-visible:outline-2 focus-visible:outline-brand ${width}`}
        >
          {candidate.reasons.map((r) => (
            <option key={`${r.source}-${r.id}`} value={r.id}>
              {r.source === "CRISIS_ALERT" ? "위기 · " : ""}
              {r.label}
            </option>
          ))}
        </select>
      ) : null}
      <Button
        variant={again ? "outlineBrand" : "primary"}
        size={wide ? "md" : "sm"}
        className={`${wide ? "h-[46px] text-sm" : "h-[38px]"} gap-1.5 ${width}`}
        disabled={busy}
        onClick={() => onStart(reason)}
      >
        <MessageSquare aria-hidden className="size-[15px]" />
        {busy ? "만드는 중…" : again ? "재회의 자료 만들기" : wide ? "사례회의 · 회의자료 만들기" : "사례회의"}
      </Button>
    </div>
  );
}
