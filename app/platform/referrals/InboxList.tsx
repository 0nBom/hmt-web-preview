"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { fetchReferralInbox, type ReferralReceipt } from "@/lib/api/referrals";
import { describeError, type DescribedError } from "@/lib/api/errors";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { EMPTY_RANGE, FilterBar, FilterDateRange, FilterSearch, inDateRange, type DateRangeValue } from "@/components/ui/FilterBar";
import { createMatcher } from "@/lib/search/hangul";

type Tab = "all" | "REQUESTED" | "CONFIRMED";
const TABS: [Tab, string][] = [["all", "전체"], ["REQUESTED", "접수 요청"], ["CONFIRMED", "확인 완료"]];
const when = (iso: string) => new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" });

export function InboxList() {
  const [tab, setTab] = useState<Tab>("REQUESTED");
  const [rows, setRows] = useState<ReferralReceipt[] | null>(null);
  const [error, setError] = useState<DescribedError | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    fetchReferralInbox().then((receipts) => { if (active) setRows(receipts); }, (e: unknown) => { if (active) setError(describeError(e)); });
    return () => { active = false; setRows(null); setError(null); };
  }, [attempt]);

  if (error) return <div className="space-y-3"><Notice title={error.title} tone="error">{error.message}</Notice><Button onClick={() => { setError(null); setAttempt((n) => n + 1); }}>다시 시도</Button></div>;
  if (!rows) return <p role="status" className="py-16 text-center text-muted">의뢰 목록을 불러오고 있어요…</p>;
  return <Inbox rows={rows} tab={tab} onTab={setTab} />;
}

function Inbox({ rows, tab, onTab }: { rows: ReferralReceipt[]; tab: Tab; onTab: (t: Tab) => void }) {
  // 서버가 상태를 주지 않는 줄은 확인 시각이 있으면 확인 완료로 본다.
  const confirmed = (r: ReferralReceipt) => (r.status ?? (r.confirmed_at ? "CONFIRMED" : "REQUESTED")) === "CONFIRMED";
  const counts = useMemo(() => ({ all: rows.length, CONFIRMED: rows.filter(confirmed).length, REQUESTED: rows.filter((r) => !confirmed(r)).length }), [rows]);
  const [query, setQuery] = useState("");
  const [range, setRange] = useState<DateRangeValue>(EMPTY_RANGE);
  const active = Boolean(query.trim() || range.from || range.to);
  const reset = () => { setQuery(""); setRange(EMPTY_RANGE); };
  const inTab = useMemo(() => rows.filter((r) => tab === "all" || (tab === "CONFIRMED") === confirmed(r)), [rows, tab]);
  // 접수 요청은 오래 기다린 순, 확인 완료는 최근 확인한 순. 학교 이름과 접수일로 거를 수 있다.
  const shown = useMemo(() => {
    const match = createMatcher(query);
    const list = inTab.filter((r) => match(r.school_name) && inDateRange(r.submitted_at, range));
    return list.sort((a, b) => (tab === "CONFIRMED" ? (b.confirmed_at ?? b.submitted_at).localeCompare(a.confirmed_at ?? a.submitted_at) : a.submitted_at.localeCompare(b.submitted_at)));
  }, [inTab, tab, query, range]);
  return <>
    <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="의뢰 구분">
      {TABS.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => onTab(id)}
        className={`h-10 rounded-full border px-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${tab === id ? "border-dark bg-dark text-white" : "border-line bg-surface text-ink hover:bg-canvas"}`}>
        {label} {counts[id]}
      </button>)}
    </div>
    <Card>
      <CardHeader title={tab === "REQUESTED" ? "접수 요청" : tab === "CONFIRMED" ? "확인 완료" : "접수 목록"} />
      <FilterBar shown={shown.length} total={inTab.length} unit="건" active={active} onReset={reset}>
        <FilterSearch value={query} onChange={setQuery} label="학교 이름 검색" placeholder="학교 이름 검색 (초성도 돼요)" width={240} />
        <FilterDateRange label="접수일" value={range} onChange={setRange} />
      </FilterBar>
      {shown.length === 0 ? <p className="border-t border-line-soft p-5 text-sm text-muted">{active ? "조건에 맞는 연계 의뢰서가 없어요." : tab === "REQUESTED" ? "확인을 기다리는 연계 의뢰서가 없어요." : tab === "CONFIRMED" ? "확인한 연계 의뢰서가 없어요." : "접수된 연계 의뢰서가 없어요."}</p> : <ul className="divide-y divide-line border-t border-line-soft">
        {shown.map((row) => <li key={row.id}><Link prefetch={false} href={`/platform/referrals/${encodeURIComponent(row.id)}`} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-canvas">
          <span className="flex items-center gap-2 font-semibold">{row.school_name}{confirmed(row) ? <Badge tone="brand">확인 완료</Badge> : <Badge tone="warn">접수 요청</Badge>}</span>
          <span className="text-sm text-muted"><time dateTime={row.submitted_at}>{when(row.submitted_at)}</time> 접수{row.confirmed_at ? <> · <time dateTime={row.confirmed_at}>{when(row.confirmed_at)}</time> 확인</> : null} · 상세 보기</span>
        </Link></li>)}
      </ul>}
    </Card>
  </>;
}
