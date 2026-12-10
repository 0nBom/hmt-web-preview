"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import type { CandidateReason, MeetingCandidate } from "@/lib/api/types";
import { CANDIDATE_STATUS } from "@/lib/support/derive";
import { FilterBar, FilterSearch, FilterSelect } from "@/components/ui/FilterBar";
import { createMatcher } from "@/lib/search/hangul";
import { CandidateAction } from "./CandidateAction";

type Kind = "" | "CRISIS" | "SIGNAL" | "NONE";
const KINDS = [{ value: "CRISIS", label: "위기 알림" }, { value: "SIGNAL", label: "교차 감지" }, { value: "NONE", label: "감지 사유 없음" }];
const STATUSES = (Object.keys(CANDIDATE_STATUS) as (keyof typeof CANDIDATE_STATUS)[]).map((k) => ({ value: k, label: CANDIDATE_STATUS[k].label }));

/** 감지 학생 목록: 학생 한 명당 한 줄. 교직원별 입력 건수는 집계하지 않는다. */
export function DetectedStudentTable({
  students,
  startingKey,
  onStart,
}: {
  students: MeetingCandidate[];
  startingKey: string | null;
  onStart: (reason: CandidateReason) => void;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [kind, setKind] = useState<Kind>("");
  const [strength, setStrength] = useState("");
  const active = Boolean(query.trim() || status || kind || strength);
  const reset = () => { setQuery(""); setStatus(""); setKind(""); setStrength(""); };

  const shown = useMemo(() => {
    const match = createMatcher(query);
    return students.filter((c) => {
      if (status && c.status !== status) return false;
      if (kind === "CRISIS" && !c.reasons.some((r) => r.source === "CRISIS_ALERT")) return false;
      if (kind === "SIGNAL" && !c.reasons.some((r) => r.source !== "CRISIS_ALERT")) return false;
      if (kind === "NONE" && c.reasons.length > 0) return false;
      if (strength === "HAS" && c.strength_count === 0) return false;
      if (strength === "NONE" && c.strength_count > 0) return false;
      return match([c.display_name, `${c.grade}학년 ${c.class_no}반`, ...c.reasons.map((r) => r.label)]);
    });
  }, [students, query, status, kind, strength]);

  return (
    <Card className="overflow-hidden">
      <CardHeader title="검토 후보 학생 목록" aside="학생 한 명당 한 줄 · 교직원별 입력 건수는 집계하지 않아요" />
      <FilterBar shown={shown.length} total={students.length} unit="명" active={active} onReset={reset}>
        <FilterSearch value={query} onChange={setQuery} label="학생 이름·감지 사유 검색" placeholder="이름·감지 사유 검색" />
        <FilterSelect value={status} onChange={setStatus} label="회의 상태" allLabel="회의 상태 전체" options={STATUSES} />
        <FilterSelect value={kind} onChange={(v) => setKind(v as Kind)} label="감지 사유 종류" allLabel="감지 사유 전체" options={KINDS} />
        <FilterSelect value={strength} onChange={setStrength} label="강점 기록" allLabel="강점 전체" options={[{ value: "HAS", label: "강점 있음" }, { value: "NONE", label: "강점 없음" }]} />
      </FilterBar>
      {students.length === 0 ? (
        <p className="border-t border-line-soft px-4 py-10 text-center text-[13px] text-muted">
          감지된 학생이 없어요. 관찰 기록이 쌓이면 여기에 올라와요.
        </p>
      ) : shown.length === 0 ? (
        <p className="border-t border-line-soft px-4 py-10 text-center text-[13px] text-muted">조건에 맞는 학생이 없어요.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-[13px]">
            <thead>
              <tr className="border-y border-line-soft bg-th text-xs font-semibold text-muted">
                <th scope="col" className="w-[190px] px-4 py-2.5 text-left">학생</th>
                <th scope="col" className="px-4 py-2.5 text-left">감지 사유</th>
                <th scope="col" className="w-[90px] px-4 py-2.5 text-left">강점</th>
                <th scope="col" className="w-[110px] px-4 py-2.5 text-left">회의 상태</th>
                <th scope="col" className="w-[170px] px-4 py-2.5 text-left">사례회의</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              {shown.map((c) => {
                const crisis = c.reasons.some((r) => r.source === "CRISIS_ALERT") && c.status === "WAITING";
                const status = CANDIDATE_STATUS[c.status];
                const busy = c.reasons.some((r) => startingKey === `${r.source}:${r.id}`);
                return (
                  <tr
                    key={c.enrollment_id}
                    className={`align-middle transition-colors ${crisis ? "bg-danger-row shadow-[inset_3px_0_0_var(--color-danger)]" : "hover:bg-canvas"}`}
                  >
                    <th scope="row" className="px-4 py-3.5 text-left">
                      <span className="block text-sm font-bold leading-5 text-ink">{c.display_name}</span>
                      <span className="mt-0.5 inline-flex items-center rounded-md bg-chip px-1.5 py-0.5 text-xs font-medium text-ink-2">
                        {c.grade}학년 {c.class_no}반 {c.student_no}번
                      </span>
                    </th>
                    <td className="px-4 py-3.5">
                      {c.reasons.length === 0 ? (
                        <span className="text-muted">-</span>
                      ) : (
                        <ul className="flex flex-wrap gap-1.5">
                          {c.reasons.map((r) => (
                            <li key={`${r.source}-${r.id}`}>
                              <Badge tone={r.source === "CRISIS_ALERT" ? "danger" : "brand"}>
                                {r.source === "CRISIS_ALERT" ? `위기 · ${r.label}` : r.label}
                              </Badge>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {c.strength_count > 0 ? <Badge tone="lime">{c.strength_count}건</Badge> : <span className="text-muted">없음</span>}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={status.tone}>{status.label}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <CandidateAction candidate={c} busy={busy} onStart={onStart} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
