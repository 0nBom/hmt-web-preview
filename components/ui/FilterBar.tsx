"use client";

import { Search } from "lucide-react";
import type { ReactNode } from "react";
import { useToday } from "@/hooks/useToday";
import { kstToday } from "@/lib/support/derive";

const control =
  "h-10 rounded-[10px] border border-line bg-surface px-3 text-[13px] text-ink focus-visible:outline-2 focus-visible:outline-brand";

/** 목록 위에 놓는 필터 한 줄. 검색·선택·기간 칸을 넣고, 끝에 "n건 / 전체 m건"과 [필터 지우기]를 보여 준다. */
export function FilterBar({ children, shown, total, unit, active, onReset }: {
  children: ReactNode; shown: number; total: number; unit: string; active: boolean; onReset: () => void;
}) {
  return (
    <div role="search" className="flex flex-wrap items-center gap-2 px-4 py-3">
      {children}
      <span className="ml-auto flex items-center gap-2 text-[13px] text-muted">
        {active ? <>{shown}{unit} / 전체 {total}{unit}</> : <>{total}{unit}</>}
        {active ? (
          <button type="button" onClick={onReset} className="font-semibold text-brand underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-brand">필터 지우기</button>
        ) : null}
      </span>
    </div>
  );
}

export function FilterSearch({ value, onChange, label, placeholder, width = 220 }: {
  value: string; onChange: (v: string) => void; label: string; placeholder: string; width?: number;
}) {
  return (
    <label className="relative block">
      <span className="sr-only">{label}</span>
      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={{ width }}
        className={`${control} pl-9 placeholder:text-muted`}
      />
    </label>
  );
}

/** 처음 항목(value "")이 "전체"인 선택 칸 */
export function FilterSelect({ value, onChange, label, allLabel, options }: {
  value: string; onChange: (v: string) => void; label: string; allLabel: string; options: { value: string; label: string }[];
}) {
  return (
    <label>
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={control}>
        <option value="">{allLabel}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

export type DateRangeValue = { from: string; to: string };
export const EMPTY_RANGE: DateRangeValue = { from: "", to: "" };

/** 날짜 기준 기간(시작일~종료일, 둘 다 포함). 비우면 그쪽은 제한하지 않는다. 종료일은 오늘까지만 고르고, 앞으로의 일정을 거를 때는 allowFuture로 푼다. */
export function FilterDateRange({ value, onChange, label, allowFuture = false }: { value: DateRangeValue; onChange: (v: DateRangeValue) => void; label: string; allowFuture?: boolean }) {
  const today = useToday();
  const limit = allowFuture ? undefined : (today ?? undefined);
  return (
    <span role="group" aria-label={label} className="flex items-center gap-1.5">
      <input type="date" aria-label={`${label} 시작일`} className={control} value={value.from} max={value.to || limit} onChange={(e) => onChange({ ...value, from: e.target.value })} />
      <span aria-hidden className="text-muted">~</span>
      <input type="date" aria-label={`${label} 종료일`} className={control} value={value.to} min={value.from || undefined} max={limit} onChange={(e) => onChange({ ...value, to: e.target.value })} />
    </span>
  );
}

/** 시각이 날짜 기간(한국 시간 기준 날짜)에 들어가는지 */
export function inDateRange(iso: string, range: DateRangeValue) {
  if (!range.from && !range.to) return true;
  const day = kstToday(new Date(iso));
  return (!range.from || day >= range.from) && (!range.to || day <= range.to);
}
