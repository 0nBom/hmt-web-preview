"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import type { School } from "@/lib/api/types";
import { createMatcher } from "@/lib/search/hangul";

const buttonClass =
  "inline-flex h-[38px] max-w-[220px] items-center gap-1.5 rounded-[10px] border border-line bg-surface px-2.5 text-[13px] text-ink focus-visible:outline-2 focus-visible:outline-brand";

/**
 * 조회할 학교를 체크박스로 고르는 드롭다운(학교 검색 포함). value가 null이면 모든 학교다.
 * 고르는 동안에는 반영하지 않고 [적용]을 눌러야 onChange로 넘어간다. 적어도 한 학교는 골라야 한다.
 */
export function SchoolFilter({ schools, value, onChange }: {
  schools: School[]; value: string[] | null; onChange: (next: string[] | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const id = useId();

  const appliedIds = useMemo(() => new Set(value ?? schools.map((s) => s.school_id)), [value, schools]);
  const match = useMemo(() => createMatcher(query), [query]);
  const visible = useMemo(() => schools.filter((s) => match(s.name)), [schools, match]);

  const close = () => setOpen(false);
  const toggleOpen = () => {
    if (open) return close();
    // 열 때마다 지금 적용된 선택에서 시작한다. 적용하지 않고 닫으면 고르던 내용은 버린다.
    setDraft(new Set(appliedIds));
    setQuery("");
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    // 한글 조합 중의 Esc는 조합만 취소한다.
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.isComposing) setOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const toggle = (sid: string) => setDraft((d) => {
    const next = new Set(d);
    if (!next.delete(sid)) next.add(sid);
    return next;
  });
  /** 지금 보이는 학교(검색 결과)를 한꺼번에 켜거나 끈다. */
  const allVisible = visible.length > 0 && visible.every((s) => draft.has(s.school_id));
  const toggleVisible = () => setDraft((d) => {
    const next = new Set(d);
    for (const s of visible) { if (allVisible) next.delete(s.school_id); else next.add(s.school_id); }
    return next;
  });

  const unchanged = draft.size === appliedIds.size && [...draft].every((x) => appliedIds.has(x));
  const apply = () => {
    if (draft.size === 0 || unchanged) return;
    onChange(schools.every((s) => draft.has(s.school_id)) ? null : schools.filter((s) => draft.has(s.school_id)).map((s) => s.school_id));
    close();
  };

  const names = schools.filter((s) => appliedIds.has(s.school_id)).map((s) => s.name);
  const label = value === null || names.length === schools.length ? "전체 학교" : names.length === 1 ? names[0] : `${names[0]} 외 ${names.length - 1}곳`;

  return (
    <div ref={root} className="relative">
      <button type="button" className={buttonClass} aria-haspopup="true" aria-expanded={open} aria-controls={id} onClick={toggleOpen} disabled={schools.length === 0}>
        <span className="truncate">{label}</span>
        <span aria-hidden className="text-[10px] text-muted">▾</span>
      </button>
      {open ? (
        <div id={id} role="group" aria-label="조회할 학교" className="absolute right-0 z-20 mt-1 w-[280px] rounded-[10px] border border-line bg-surface p-2 shadow-lg">
          <input
            autoFocus
            type="search"
            aria-label="학교 검색"
            placeholder="학교 이름 검색 (초성도 돼요)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="mb-1.5 h-9 w-full rounded-lg border border-line px-2.5 text-[13px] text-ink focus-visible:outline-2 focus-visible:outline-brand"
          />
          <label className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-[13px] font-semibold text-ink hover:bg-canvas">
            <input type="checkbox" checked={allVisible} onChange={toggleVisible} disabled={visible.length === 0} />
            {query.trim() ? "검색 결과 전체" : "전체 학교"}
            <span className="ml-auto text-xs font-normal text-muted">{draft.size}/{schools.length}곳 선택</span>
          </label>
          <div className="max-h-[240px] overflow-y-auto">
            {visible.length === 0 ? <p className="px-2 py-3 text-[13px] text-muted">찾는 학교가 없어요.</p> : null}
            {visible.map((s) => (
              <label key={s.school_id} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-[13px] text-ink hover:bg-canvas">
                <input type="checkbox" checked={draft.has(s.school_id)} onChange={() => toggle(s.school_id)} />
                <span className="min-w-0 truncate">{s.name}</span>
              </label>
            ))}
          </div>
          <div className="mt-1.5 flex items-center justify-end gap-2 border-t border-line-soft pt-2">
            {draft.size === 0 ? <span role="alert" className="mr-auto text-xs text-danger">한 곳 이상 골라 주세요</span> : null}
            <Button size="sm" onClick={close}>취소</Button>
            <Button size="sm" variant="primary" disabled={draft.size === 0 || unchanged} onClick={apply}>적용</Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
