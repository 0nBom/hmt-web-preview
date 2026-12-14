"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { createMatcher } from "@/lib/search/hangul";

export type SelectOption = {
  value: string;
  label: string;
  /** 검색에도 쓰이는 보조 텍스트(예: 영문 학교 코드) */
  hint?: string;
  disabled?: boolean;
  /** 비활성 이유(옵션 오른쪽에 표시) */
  disabledReason?: string;
};

/**
 * 검색 가능한 select(ARIA combobox + listbox).
 * 입력으로 이름·보조 텍스트를 검색하고, ↑↓로 이동, Enter로 선택, Esc로 닫는다.
 */
export function SearchableSelect({
  label,
  options,
  value,
  onChange,
  placeholder = "선택해 주세요",
  emptyText = "검색 결과가 없어요",
  disabled,
  error,
  loading,
}: {
  label: string;
  options: SelectOption[];
  value: string | null;
  onChange: (value: string) => void;
  placeholder?: string;
  emptyText?: string;
  disabled?: boolean;
  error?: string;
  loading?: boolean;
}) {
  const id = useId();
  const listboxId = `${id}-listbox`;
  const optionId = (i: number) => `${id}-option-${i}`;

  const [open, setOpen] = useState(false);
  /** null이면 입력 중이 아님(선택된 항목 이름을 보여 준다) */
  const [query, setQuery] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const selected = options.find((o) => o.value === value) ?? null;

  const filtered = useMemo(() => {
    const match = createMatcher(query ?? "");
    // 이름과 보조 텍스트를 따로 맞춘다. 이어 붙이면 두 칸에 걸친 글자가 맞는다.
    return options.filter((o) => match([o.label, o.hint ?? ""]));
  }, [options, query]);

  useEffect(() => {
    if (open) document.getElementById(optionId(active))?.scrollIntoView({ block: "nearest" });
    // optionId는 id에만 의존한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active]);

  const close = () => {
    setOpen(false);
    setQuery(null);
  };

  const choose = (option: SelectOption | undefined) => {
    if (!option || option.disabled) return;
    onChange(option.value);
    close();
  };

  /** 비활성 옵션을 건너뛰어 다음 위치를 찾는다. */
  const move = (step: 1 | -1) => {
    if (filtered.length === 0) return;
    let next = active;
    for (let n = 0; n < filtered.length; n += 1) {
      next = (next + step + filtered.length) % filtered.length;
      if (!filtered[next].disabled) break;
    }
    setActive(next);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // 한글 등을 조합하는 중의 키는 조합을 끝내려는 키다. 여기서 선택하면 곧 확정되는 글자가 선택된 이름 뒤에 다시 붙는다
    // ("상" 조합 중 Enter → "…고등학교상"). Safari는 확정하는 Enter를 isComposing 없이 keyCode 229로 보낸다.
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!open) setOpen(true);
        else move(1);
        break;
      case "ArrowUp":
        e.preventDefault();
        if (!open) setOpen(true);
        else move(-1);
        break;
      case "Enter":
        if (open) {
          e.preventDefault();
          choose(filtered[active]);
        }
        break;
      case "Escape":
        if (open) {
          e.preventDefault();
          close();
        }
        break;
      case "Tab":
        close();
        break;
    }
  };

  const shown = open && query !== null ? query : (selected?.label ?? "");

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          ref={inputRef}
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={open && filtered[active] ? optionId(active) : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          autoComplete="off"
          disabled={disabled}
          placeholder={loading ? "학교 목록을 불러오는 중…" : placeholder}
          value={shown}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => {
            if (!disabled) setOpen(true);
          }}
          onClick={() => !disabled && setOpen(true)}
          onBlur={close}
          onKeyDown={onKeyDown}
          className={`h-11 w-full rounded-[10px] border bg-surface pl-3.5 pr-10 text-sm text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-brand disabled:bg-canvas ${error ? "border-danger" : "border-line"}`}
        />
        <ChevronDown
          aria-hidden
          className={`pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted transition-transform ${open ? "rotate-180" : ""}`}
        />
      </div>

      {open ? (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={label}
          // 입력창이 포커스를 잃지 않도록 마우스 누름을 막는다.
          onMouseDown={(e) => e.preventDefault()}
          className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-[10px] border border-line bg-surface py-1 shadow-[0_8px_24px_rgba(31,42,40,0.12)]"
        >
          {filtered.length === 0 ? (
            <li role="presentation" className="px-3.5 py-3 text-[13px] text-muted">
              {emptyText}
            </li>
          ) : (
            filtered.map((o, i) => (
              <li
                key={o.value}
                id={optionId(i)}
                role="option"
                aria-selected={o.value === value}
                aria-disabled={o.disabled || undefined}
                onMouseEnter={() => !o.disabled && setActive(i)}
                onClick={() => choose(o)}
                className={`flex cursor-pointer items-center gap-2 px-3.5 py-2.5 text-sm ${
                  o.disabled ? "cursor-not-allowed text-muted" : "text-ink"
                } ${i === active && !o.disabled ? "bg-brand-row" : ""}`}
              >
                <span className="min-w-0 flex-1">
                  <span className={`block truncate ${o.value === value ? "font-semibold" : ""}`}>{o.label}</span>
                  {o.hint ? <span className="block truncate text-xs text-muted">{o.hint}</span> : null}
                </span>
                {o.disabled && o.disabledReason ? (
                  <span className="shrink-0 text-xs text-danger">{o.disabledReason}</span>
                ) : null}
                {o.value === value ? <Check aria-hidden className="size-4 shrink-0 text-brand" /> : null}
              </li>
            ))
          )}
        </ul>
      ) : null}

      <p role="status" className="sr-only">
        {open ? (filtered.length === 0 ? emptyText : `${filtered.length}개 학교`) : ""}
      </p>
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
