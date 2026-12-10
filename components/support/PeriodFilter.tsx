"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/Button";
import { customRangeError, kstToday, MAX_RANGE_DAYS, PERIODS, type CustomRange } from "@/lib/support/derive";

const field =
  "h-[38px] rounded-[10px] border border-line bg-surface px-2.5 text-[13px] text-ink focus-visible:outline-2 focus-visible:outline-brand";
const noop = () => () => {};
/** 오늘 날짜(한국 시간). 서버 렌더링 때는 null이라 브라우저에서 그릴 때 채워진다. */
const useToday = () => useSyncExternalStore(noop, () => kstToday(new Date()), () => null);

/**
 * 통계 기간 선택: 미리 정한 기간(presets, 기본은 이번 달·지난 달·이번 학기) 또는 "직접 설정"(달력으로 시작일~종료일).
 * period가 "custom"이면 직접 설정이다.
 * 직접 설정은 고르는 동안에는 반영하지 않고 [적용]을 눌러야 통계에 반영된다.
 * 종료일은 사용하는 날(오늘)까지만 고를 수 있고, 기간은 최대 366일이다.
 */
export function PeriodFilter({ period, custom, onPeriod, onCustom, presets = PERIODS, id = "period" }: {
  period: string; custom: CustomRange | null; onPeriod: (next: string) => void; onCustom: (next: CustomRange) => void;
  presets?: { id: string; label: string }[]; id?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label htmlFor={id}>기간</label>
      <select id={id} className={field} value={period} onChange={(e) => onPeriod(e.target.value)}>
        {presets.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
        <option value="custom">직접 설정</option>
      </select>
      {period === "custom" && custom ? <CustomRangeForm applied={custom} onApply={onCustom} /> : null}
    </div>
  );
}

/** 고르는 중인 값(draft)은 여기서만 들고 있다가 [적용]을 누를 때 바깥으로 넘긴다. 직접 설정을 고를 때마다 새로 마운트되어 적용된 값에서 시작한다. */
function CustomRangeForm({ applied, onApply }: { applied: CustomRange; onApply: (next: CustomRange) => void }) {
  const today = useToday();
  const [draft, setDraft] = useState(applied);
  const error = today ? customRangeError(draft, today) : null;
  const unchanged = draft.from === applied.from && draft.to === applied.to;
  return (
    <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); if (!error && !unchanged) onApply(draft); }}>
      <input type="date" aria-label="시작일" className={field} value={draft.from} max={draft.to && draft.to < (today ?? draft.to) ? draft.to : (today ?? undefined)}
        aria-invalid={Boolean(error)} onChange={(e) => setDraft({ ...draft, from: e.target.value })} />
      <span aria-hidden>~</span>
      <input type="date" aria-label="종료일" className={field} value={draft.to} min={draft.from || undefined} max={today ?? undefined}
        aria-invalid={Boolean(error)} onChange={(e) => setDraft({ ...draft, to: e.target.value })} />
      <Button type="submit" size="sm" className="h-[38px]" disabled={Boolean(error) || unchanged}>적용</Button>
      <span className="text-xs text-muted">종료일은 오늘까지, 최대 {MAX_RANGE_DAYS}일</span>
      {error ? <span role="alert" className="basis-full text-xs font-semibold text-danger">{error}</span> : null}
    </form>
  );
}
