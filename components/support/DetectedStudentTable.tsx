"use client";

import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import type { CandidateReason, MeetingCandidate } from "@/lib/api/types";
import { CANDIDATE_STATUS } from "@/lib/support/derive";
import { CandidateAction } from "./CandidateAction";

/** 감지 학생 목록: 학생 한 명당 한 줄. 줄을 고르면 오른쪽 패널에 자세히 보인다. 교직원별 입력 건수는 집계하지 않는다. */
export function DetectedStudentTable({
  students,
  selectedId,
  onSelect,
  startingKey,
  onStart,
}: {
  students: MeetingCandidate[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  startingKey: string | null;
  onStart: (reason: CandidateReason) => void;
}) {
  return (
    <Card className="overflow-hidden">
      <CardHeader title="검토 후보 학생 목록" aside="학생 한 명당 한 줄 · 교직원별 입력 건수는 집계하지 않아요" />
      {students.length === 0 ? (
        <p className="border-t border-line-soft px-4 py-8 text-center text-[13px] text-muted">
          감지된 학생이 없어요. 관찰 기록이 쌓이면 여기에 올라와요.
        </p>
      ) : (
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="bg-th text-xs font-semibold text-muted">
              <th scope="col" className="px-4 py-2.5 text-left">학생</th>
              <th scope="col" className="px-4 py-2.5 text-left">감지 사유</th>
              <th scope="col" className="px-4 py-2.5 text-left">강점</th>
              <th scope="col" className="px-4 py-2.5 text-left">회의 상태</th>
              <th scope="col" className="px-4 py-2.5 text-left">사례회의</th>
            </tr>
          </thead>
          <tbody>
            {students.map((c) => {
              const active = c.enrollment_id === selectedId;
              const crisis = c.reasons.some((r) => r.source === "CRISIS_ALERT") && c.status === "WAITING";
              const status = CANDIDATE_STATUS[c.status];
              const busy = c.reasons.some((r) => startingKey === `${r.source}:${r.id}`);
              return (
                <tr key={c.enrollment_id} className={`border-t border-line-soft ${crisis ? "bg-danger-row" : active ? "bg-brand-row" : "hover:bg-canvas"}`}>
                  <th scope="row" className="px-4 py-0 text-left">
                    <button
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSelect(c.enrollment_id)}
                      className="flex w-full flex-col items-start py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
                    >
                      <span className="text-sm font-semibold text-ink">{c.display_name}</span>
                      <span className="text-xs font-normal text-muted">{c.grade}학년 {c.class_no}반</span>
                    </button>
                  </th>
                  <td className="px-4 py-3 text-ink-2">{c.reasons.length ? c.reasons.map((r) => r.label).join(" · ") : "-"}</td>
                  <td className="px-4 py-3 font-semibold text-lime-ink">{c.strength_count > 0 ? c.strength_count : "없음"}</td>
                  <td className="px-4 py-3">
                    <Badge tone={status.tone}>{status.label}</Badge>
                  </td>
                  <td className="px-4 py-2">
                    <CandidateAction candidate={c} busy={busy} onStart={onStart} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </Card>
  );
}
