"use client";

import Link from "next/link";
import { Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { EMPTY_RANGE, FilterBar, FilterDateRange, FilterSelect, inDateRange, type DateRangeValue } from "@/components/ui/FilterBar";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { ToastOnChange } from "@/components/ui/ToastOnChange";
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

export function MeetingsView({ embedded = false }: { embedded?: boolean } = {}) {
  const paths = useSupportPaths();
  const [tab, setTab] = useState<Tab>("upcoming");
  // 지난 회의의 지원 여부는 서버가 거른다: 전체는 쿼리를 생략하고, 지원 필요 true·지원 불필요 false를 보낸다.
  const [support, setSupport] = useState<"" | "true" | "false">("");
  const s = useMeetingList(tab === "past" && support !== "" ? support === "true" : null);
  const { confirm, dialog } = useConfirm();
  // 삭제는 학교 관리자 화면(/school)에서만 보여 준다. 서버도 학교 관리자만 허용한다.
  const canDelete = paths.detections === "/school/stats";
  const askDelete = async (m: MeetingSummary) => {
    const finalized = m.state === "FINALIZED";
    const ok = await confirm(finalized
      ? {
          title: "이 회의를 지난 회의 목록에서 숨길까요?",
          message: `${m.title}\n목록에서만 숨겨져요. 회의 결과와 지원 상태, 연계 의뢰서, 통계는 그대로 남아요.`,
          confirmLabel: "목록에서 숨기기",
          tone: "danger",
        }
      : {
          title: "이 사례회의를 삭제할까요?",
          message: `${m.title}\n소집한 일정이 있으면 취소되고 참석자에게 취소 알림이 가요. 삭제한 회의는 다시 열 수 없어요. 관찰 기록은 그대로이고, 감지 사유가 남아 있으면 감지 학생으로 다시 올라와요.`,
          confirmLabel: "삭제",
          tone: "danger",
        });
    if (ok) await s.remove(m);
  };
  const [query, setQuery] = useState("");
  const [year, setYear] = useState("");
  const [level, setLevel] = useState("");
  const [scheduled, setScheduled] = useState("");
  const [range, setRange] = useState<DateRangeValue>(EMPTY_RANGE);
  const active = Boolean(query.trim() || support || year || level || scheduled || range.from || range.to);
  const reset = () => { setQuery(""); setSupport(""); setYear(""); setLevel(""); setScheduled(""); setRange(EMPTY_RANGE); };
  // 탭을 바꾸면 그 탭에서 쓰지 않는 조건은 빼 둔다(지원 단계는 지난 회의만, 일정 유무는 예정된 회의만).
  const changeTab = (next: Tab) => { setTab(next); setSupport(""); setLevel(""); setScheduled(""); };
  const years = useMemo(() => [...new Set(s.meetings.map((m) => m.academic_year))].sort((a, b) => b - a), [s.meetings]);

  // 확정됐거나 소집이 취소된 회의는 "지난 회의"에 둔다. 아직 읽지 못한 소집은 예정으로 본다.
  const inTab = useMemo(() => {
    const done = (m: MeetingSummary) => m.state === "FINALIZED" || s.convocations[m.id]?.state === "CANCELLED";
    return s.meetings.filter((m) => (tab === "upcoming" ? !done(m) : done(m)));
  }, [s.meetings, s.convocations, tab]);

  const shown = useMemo(() => {
    const match = createMatcher(query);
    const start = (m: MeetingSummary) => s.convocations[m.id]?.starts_at ?? "";
    const list = inTab.filter((m) => {
      const c = s.convocations[m.id];
      if (!match([m.title, m.student?.name ?? ""])) return false;
      if (year && String(m.academic_year) !== year) return false;
      if (level === "UNCONFIRMED" ? m.support_level !== null : level && m.support_level !== level) return false;
      // 소집을 아직 읽는 중(undefined)인 회의는 일정 유무를 알 수 없어서 걸러내지 않는다.
      if (scheduled === "SET" && c === null) return false;
      if (scheduled === "UNSET" && c !== null && c !== undefined) return false;
      // 일정 기간은 소집된 시작 시각, 소집이 없으면 만든 날짜로 본다.
      return inDateRange(c?.starts_at ?? m.created_at, range);
    });
    // 예정은 가까운 일정부터(일정 없는 회의는 맨 뒤), 지난 회의는 최근에 만든 순.
    return tab === "upcoming"
      ? list.sort((a, b) => (start(a) || "9").localeCompare(start(b) || "9"))
      : list.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [inTab, s.convocations, tab, query, year, level, scheduled, range]);

  const attendees = (c: Convocation | null | undefined) => {
    if (c === undefined) return "…";
    if (!c || c.participant_ids.length === 0) return "-";
    const names = (c.participants ?? []).map(participantLabel);
    if (names.length === 0) return `${c.participant_ids.length}명`;
    return names.length > 4 ? `${names.slice(0, 4).join(", ")} 외 ${names.length - 4}명` : names.join(", ");
  };

  return (
    <>
      {dialog}
      <ToastOnChange tone="error" value={s.removeError} />
      <PageHeader section={embedded} id={embedded ? "meetings" : undefined}
        title="사례회의"
        description="학교 전체 회의 목록이에요. 새 회의는 감지 통계에서 학생을 골라 열어요."
        aside={
          <label className="relative block w-[266px]">
            <span className="sr-only">학생 이름·회의 제목으로 찾기</span>
            <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-placeholder" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="학생 이름·회의 제목 찾기"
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
            onClick={() => changeTab(id)}
            className={`h-10 rounded-full border px-[22px] text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
              tab === id ? "border-dark bg-dark text-white" : "border-line bg-surface text-ink hover:bg-canvas"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {s.query.isPending ? <LoadingBlock label="회의를 불러오는 중이에요" variant="list" /> : null}
      {s.error ? (
        <div className="space-y-3">
          <Notice tone="error" title={s.error.title}>{s.error.message}</Notice>
          <Button onClick={() => void s.reload()}>다시 시도</Button>
        </div>
      ) : null}

      {s.query.isSuccess ? (
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          {tab === "past" ? (
            <div className="flex flex-wrap gap-1.5 px-4 pt-3.5" role="group" aria-label="지원 여부">
              {([["", "전체"], ["true", "지원 (지원 필요)"], ["false", "관찰 (지원 불필요)"]] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={support === id}
                  onClick={() => setSupport(id)}
                  className={`h-9 rounded-full border px-4 text-[13px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                    support === id ? "border-brand bg-brand-soft text-brand-dark" : "border-line bg-surface text-ink hover:bg-canvas"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          ) : null}
          <FilterBar shown={shown.length} total={inTab.length} unit="건" active={active} onReset={reset}>
            <FilterSelect value={year} onChange={setYear} label="학년도" allLabel="학년도 전체" options={years.map((y) => ({ value: String(y), label: `${y}학년도` }))} />
            {tab === "past" ? (
              <FilterSelect value={level} onChange={setLevel} label="지원 단계" allLabel="지원 단계 전체"
                options={[...Object.entries(SUPPORT_LEVEL_LABEL).map(([value, label]) => ({ value, label })), { value: "UNCONFIRMED", label: "단계 미정" }]} />
            ) : (
              <FilterSelect value={scheduled} onChange={setScheduled} label="일정 유무" allLabel="일정 전체" options={[{ value: "SET", label: "일정 있음" }, { value: "UNSET", label: "일정 미정" }]} />
            )}
            <FilterDateRange label="일정 기간" value={range} onChange={setRange} allowFuture />
          </FilterBar>
          {shown.length === 0 ? (
            <p className="border-t border-line-soft px-4 py-10 text-center text-[13px] text-muted">
              {active ? "조건에 맞는 회의가 없어요." : tab === "upcoming" ? "예정된 회의가 없어요." : "지난 회의가 없어요."}{" "}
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
                        {m.student ? (
                          <>
                            <span className="block text-sm font-semibold text-ink">{m.student.name}</span>
                            <span className="block text-xs text-muted">{m.student.grade}학년 {m.student.class_no}반 {m.student.student_no}번 · {m.academic_year}학년도</span>
                          </>
                        ) : (
                          <span className="block text-xs text-muted">{m.academic_year}학년도</span>
                        )}
                      </td>
                      <td className="px-3 py-3 align-middle">
                        <span className="mb-1 block text-xs text-ink-2">{m.title}</span>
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
                          {canDelete ? (
                            <Button size="sm" disabled={s.removing === m.id} onClick={() => void askDelete(m)} className="!h-9 !border-danger !text-danger" aria-label={`${m.title} ${m.state === "FINALIZED" ? "목록에서 숨기기" : "삭제"}`}>
                              <Trash2 aria-hidden className="mr-1 size-3.5" />{m.state === "FINALIZED" ? "숨기기" : "삭제"}
                            </Button>
                          ) : null}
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
