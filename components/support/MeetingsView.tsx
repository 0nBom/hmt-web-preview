"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { useMeetingList } from "@/hooks/useMeetings";
import { participantLabel } from "@/lib/support/participants";
import type { Convocation, MeetingSummary } from "@/lib/api/types";
import { SUPPORT_LEVEL_LABEL, whenLabel } from "@/lib/support/derive";
import { useSupportPaths } from "./useSupportPaths";
import { LoadingBlock } from "@/components/ui/Skeleton";
import { createMatcher } from "@/lib/search/hangul";

type Tab = "upcoming" | "past";
const linkButton =
  "inline-flex h-9 items-center whitespace-nowrap rounded-[9px] border px-3 text-[13px] font-semibold focus-visible:outline-2 focus-visible:outline-brand";

export function MeetingsView() {
  const paths = useSupportPaths();
  const s = useMeetingList();
  const [tab, setTab] = useState<Tab>("upcoming");
  const [query, setQuery] = useState("");

  const shown = useMemo(() => {
    const match = createMatcher(query);
    const start = (m: MeetingSummary) => s.convocations[m.id]?.starts_at ?? "";
    // 확정됐거나 소집이 취소된 회의는 "지난 회의"에 둔다. 아직 읽지 못한 소집은 예정으로 본다.
    const done = (m: MeetingSummary) => m.state === "FINALIZED" || s.convocations[m.id]?.state === "CANCELLED";
    const list = s.meetings.filter((m) => (tab === "upcoming" ? !done(m) : done(m)) && match(m.title));
    // 예정은 가까운 일정부터(일정 없는 회의는 맨 뒤), 지난 회의는 최근에 만든 순.
    return tab === "upcoming"
      ? list.sort((a, b) => (start(a) || "9").localeCompare(start(b) || "9"))
      : list.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [s.meetings, s.convocations, tab, query]);

  const attendees = (c: Convocation | null | undefined) => {
    if (c === undefined) return "…";
    if (!c || c.participant_ids.length === 0) return "-";
    const names = (c.participants ?? []).map(participantLabel);
    if (names.length === 0) return `${c.participant_ids.length}명`;
    return names.length > 4 ? `${names.slice(0, 4).join(", ")} 외 ${names.length - 4}명` : names.join(", ");
  };

  return (
    <>
      <PageHeader
        title="사례회의"
        description="학교 전체 회의 목록이에요. 새 회의는 감지 통계에서 학생을 골라 열어요."
        aside={
          <label className="relative block w-[266px]">
            <span className="sr-only">학생 이름으로 찾기</span>
            <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-placeholder" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="학생 이름으로 찾기"
              className="h-11 w-full rounded-[10px] border border-line bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-placeholder focus-visible:outline-2 focus-visible:outline-brand"
            />
          </label>
        }
      />

      <div className="flex gap-1.5" role="tablist" aria-label="회의 구분">
        {([["upcoming", "예정된 회의"], ["past", "지난 회의"]] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`h-10 rounded-full border px-[22px] text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
              tab === id ? "border-dark bg-dark text-white" : "border-line bg-surface text-ink hover:bg-canvas"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {s.status === "loading" ? <LoadingBlock label="회의를 불러오는 중이에요" variant="list" /> : null}
      {s.status === "error" && s.error ? (
        <div className="space-y-3">
          <Notice tone="error" title={s.error.title}>{s.error.message}</Notice>
          <Button onClick={s.reload}>다시 시도</Button>
        </div>
      ) : null}

      {s.status === "ready" ? (
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          {shown.length === 0 ? (
            <p className="px-4 py-10 text-center text-[13px] text-muted">
              {query.trim() ? "찾는 회의가 없어요." : tab === "upcoming" ? "예정된 회의가 없어요." : "지난 회의가 없어요."}{" "}
              <Link href={paths.detections} className="font-semibold text-brand underline-offset-2 hover:underline">감지 통계 보기</Link>
            </p>
          ) : (
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="bg-th text-xs font-semibold text-muted">
                  <th scope="col" className="px-4 py-2.5 text-left">일시</th>
                  <th scope="col" className="px-3 py-2.5 text-left">학생</th>
                  <th scope="col" className="px-3 py-2.5 text-left">회의</th>
                  <th scope="col" className="px-3 py-2.5 text-left">참석자</th>
                  <th scope="col" className="px-3 py-2.5 text-left">회의자료</th>
                  <th scope="col" className="px-4 py-2.5"><span className="sr-only">열기</span></th>
                </tr>
              </thead>
              <tbody>
                {shown.map((m) => {
                  const c = s.convocations[m.id];
                  const failedConv = Boolean(s.failed[m.id]);
                  return (
                    <tr key={m.id} className="border-t border-line-soft">
                      <th scope="row" className="px-4 py-3 text-left align-middle">
                        <span className="block text-sm font-semibold text-ink">{c ? whenLabel(c.starts_at) : failedConv ? "일정을 못 읽었어요" : c === undefined ? "…" : "일정 미정"}</span>
                        {failedConv ? (
                          <button type="button" onClick={() => void s.retryConvocation(m.id)} className="text-xs font-semibold text-brand underline-offset-2 hover:underline">다시 읽기</button>
                        ) : null}
                        <span className="block text-xs font-normal text-muted">{c?.location ?? ""}</span>
                      </th>
                      <td className="px-3 py-3 align-middle">
                        <span className="block text-sm font-semibold text-ink">{m.title}</span>
                        <span className="block text-xs text-muted">{m.academic_year}학년도</span>
                      </td>
                      <td className="px-3 py-3 align-middle">
                        {m.state === "FINALIZED" ? (
                          <Badge tone="brand">{m.support_level ? SUPPORT_LEVEL_LABEL[m.support_level] : "확정"}</Badge>
                        ) : c?.state === "CANCELLED" ? (
                          <Badge tone="danger">소집 취소</Badge>
                        ) : (
                          <Badge tone="info">{c ? "예정" : failedConv ? "확인 필요" : "초안"}</Badge>
                        )}
                      </td>
                      <td className="px-3 py-3 align-middle text-ink-2">{attendees(c)}</td>
                      <td className="px-3 py-3 align-middle text-ink-2">생성됨</td>
                      <td className="px-4 py-3 text-right align-middle">
                        <span className="inline-flex gap-1.5">
                          <Link href={paths.meeting(m.id)} className={`${linkButton} border-line bg-surface text-ink hover:bg-canvas`}>회의자료</Link>
                          <Link href={paths.session(m.id)} className={`${linkButton} border-brand bg-brand text-white hover:bg-brand-dark`}>
                            {m.state === "DRAFT" ? "회의 시작" : "결정 보기"}
                          </Link>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      ) : null}
    </>
  );
}
