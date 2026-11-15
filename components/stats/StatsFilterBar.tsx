"use client";

import { GRADES, TERMS, type Grade, type TermFilter } from "@/lib/stats/areas";
import type { StatsFilter } from "@/lib/stats/aggregate";

function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-2">
      <span className="text-xs font-semibold text-muted">{label}</span>
      <div className="inline-flex rounded-[10px] border border-line bg-surface p-0.5">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(o.value)}
              className={`h-8 whitespace-nowrap rounded-[8px] px-3 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand ${
                on ? "bg-brand-soft text-brand-dark" : "text-ink-2 hover:bg-canvas"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** 기간(학기)과 학년을 고르는 필터. 고르면 같은 데이터를 클라이언트에서 다시 집계한다. */
export function StatsFilterBar({
  value,
  onChange,
}: {
  value: StatsFilter;
  onChange: (value: StatsFilter) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
      <Segmented<TermFilter>
        label="기간"
        options={TERMS.map((t) => ({ value: t.id, label: t.label }))}
        value={value.term}
        onChange={(term) => onChange({ ...value, term })}
      />
      <Segmented<Grade | "all">
        label="학년"
        options={[{ value: "all", label: "전체" }, ...GRADES.map((g) => ({ value: g, label: `${g}학년` }))]}
        value={value.grade}
        onChange={(grade) => onChange({ ...value, grade })}
      />
    </div>
  );
}
