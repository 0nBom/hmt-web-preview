"use client";

import { useEffect, useId, useRef, useState } from "react";

const buttonClass =
  "inline-flex h-[38px] items-center gap-1.5 rounded-[10px] border border-line bg-surface px-2.5 text-[13px] text-ink focus-visible:outline-2 focus-visible:outline-brand";

/**
 * 학년별로 통계에 넣을지 켜고 끄는 드롭다운. value가 null이면 모든 학년이 켜진 상태다.
 * 적어도 한 학년은 켜 둬야 해서, 마지막 하나는 끌 수 없다.
 */
export function GradeFilter({ options, value, onChange }: {
  options: number[]; value: number[] | null; onChange: (next: number[] | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const on = value ?? options;
  const all = options.every((g) => on.includes(g));

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const toggle = (g: number) => {
    const next = on.includes(g) ? on.filter((x) => x !== g) : [...on, g];
    if (next.length > 0) onChange(next.sort((a, b) => a - b));
  };
  const label = all ? "전체 학년" : `${on.join("·")}학년`;

  return (
    <div ref={root} className="relative">
      <button type="button" className={buttonClass} aria-haspopup="true" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
        {label}
        <span aria-hidden className="text-[10px] text-muted">▾</span>
      </button>
      {open ? (
        <div id={id} role="group" aria-label="통계에 포함할 학년" className="absolute right-0 z-20 mt-1 min-w-[150px] rounded-[10px] border border-line bg-surface p-1.5 shadow-lg">
          <label className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-[13px] font-semibold text-ink hover:bg-canvas">
            <input type="checkbox" checked={all} onChange={() => onChange(null)} disabled={all} />
            전체 학년
          </label>
          {options.map((g) => (
            <label key={g} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-[13px] text-ink hover:bg-canvas">
              <input type="checkbox" checked={on.includes(g)} onChange={() => toggle(g)} disabled={on.length === 1 && on.includes(g)} />
              {g}학년
            </label>
          ))}
        </div>
      ) : null}
    </div>
  );
}
