"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { getCandidateCriteria, saveCandidateCriteria } from "@/lib/api/endpoints";
import { describeError, type DescribedError } from "@/lib/api/errors";
import type { MeetingCandidateCriteria } from "@/lib/api/types";
import { invalidateAfterCriteria } from "@/lib/query/invalidate";
import { queryKeys } from "@/lib/query/keys";
import { ToastOnChange } from "@/components/ui/ToastOnChange";

const box =
  "h-10 rounded-lg border border-line bg-surface text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand disabled:bg-canvas";
const toNum = (v: string) => (/^\d{1,2}$/.test(v) ? Number(v) : NaN);

/** 학교 관리자가 사례회의 후보를 감지하는 기준(같은 영역·항목, 교직원 수, 기간, 위기 즉시 알림)을 정한다. */
export function CriteriaCard() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: queryKeys.candidateCriteria, queryFn: ({ signal }) => getCandidateCriteria(signal) });
  const saved = query.data ?? null;
  const loadError = query.isError && !saved ? describeError(query.error) : null;
  const setSaved = (c: MeetingCandidateCriteria) => {
    client.setQueryData(queryKeys.candidateCriteria, c);
    // 감지 기준이 바뀌면 후보(감지 학생)도 달라진다.
    void invalidateAfterCriteria(client);
  };

  return (
    <Card>
      <CardHeader title="감지 기준" />
      <div className="px-[18px] pb-[18px]">
        {saved ? <CriteriaForm key={JSON.stringify(saved)} initial={saved} onSaved={setSaved} /> : null}
        {!saved && !loadError ? <p role="status" className="py-6 text-sm text-muted">감지 기준을 불러오는 중이에요…</p> : null}
        {loadError ? (
          <div className="space-y-3">
            <Notice tone="error" title={loadError.title}>{loadError.message}</Notice>
            <Button onClick={() => void query.refetch()}>다시 시도</Button>
          </div>
        ) : null}
      </div>
    </Card>
  );
}

function CriteriaForm({ initial, onSaved }: { initial: MeetingCandidateCriteria; onSaved: (c: MeetingCandidateCriteria) => void }) {
  const [matchBy, setMatchBy] = useState(initial.match_by);
  const [authors, setAuthors] = useState(String(initial.min_authors));
  const [days, setDays] = useState(String(initial.window_days));
  const [crisis, setCrisis] = useState(initial.crisis_immediate);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DescribedError | null>(null);
  const [done, setDone] = useState(false);

  const a = toNum(authors);
  const d = toNum(days);
  const invalid = !(a >= 1 && a <= 20) ? "교직원 수는 1~20명으로 입력해 주세요." : !(d >= 1 && d <= 31) ? "기간은 1~31일로 입력해 주세요." : null;
  const dirty = matchBy !== initial.match_by || a !== initial.min_authors || d !== initial.window_days || crisis !== initial.crisis_immediate;

  const save = async () => {
    if (invalid || busy) return;
    setBusy(true);
    setError(null);
    setDone(false);
    try {
      const next = await saveCandidateCriteria({ match_by: matchBy, min_authors: a, window_days: d, crisis_immediate: crisis });
      setDone(true);
      onSaved(next);
    } catch (e) {
      setError(describeError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); void save(); }} className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-3 text-sm text-ink">
        <span>같은</span>
        <select aria-label="같은 영역 또는 항목" value={matchBy} disabled={busy} onChange={(e) => setMatchBy(e.target.value as MeetingCandidateCriteria["match_by"])} className={`${box} w-[76px] px-2`}>
          <option value="DOMAIN">영역</option>
          <option value="ITEM">항목</option>
        </select>
        <span>을 서로 다른 교직원</span>
        <input aria-label="교직원 수" inputMode="numeric" maxLength={2} value={authors} disabled={busy} onChange={(e) => setAuthors(e.target.value.replace(/\D/g, ""))} className={`${box} w-14 text-center`} />
        <span>명이</span>
        <input aria-label="기간(일)" inputMode="numeric" maxLength={2} value={days} disabled={busy} onChange={(e) => setDays(e.target.value.replace(/\D/g, ""))} className={`${box} w-14 text-center`} />
        <span>일 안에 기록하면 알림</span>
      </div>
      <label className="flex items-center justify-between gap-3 text-sm text-ink">
        위기(C) 기록은 바로 알림
        <input type="checkbox" checked={crisis} disabled={busy} onChange={(e) => setCrisis(e.target.checked)} className="size-5 accent-brand" />
      </label>
      <p className="text-xs leading-[18px] text-muted">바꾼 기준은 다음 기록부터 반영돼요. 이미 올라온 후보는 그대로예요.</p>
      {touchedInvalid(invalid, dirty)}
      <ToastOnChange tone="error" value={error} />
      <div className="flex items-center gap-3">
        <Button type="submit" variant="primary" disabled={busy || !dirty || invalid !== null}>{busy ? "저장하는 중…" : "기준 저장"}</Button>
        {done && !dirty ? <span role="status" className="text-xs text-brand-dark">저장했어요.</span> : null}
      </div>
    </form>
  );
}

const touchedInvalid = (invalid: string | null, dirty: boolean) =>
  invalid && dirty ? <p role="alert" className="text-xs text-danger">{invalid}</p> : null;
