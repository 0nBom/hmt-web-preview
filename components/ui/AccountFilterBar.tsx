"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ACCOUNT_STATE } from "@/lib/api/labels";
import type { AccountState } from "@/lib/api/types";

export type AccountFilterValue = { state: AccountState | ""; q: string };

const field =
  "h-9 rounded-[9px] border border-line bg-surface px-2.5 text-[13px] text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-brand";

/** 계정 목록 조건: 아이디 검색(q, 1~64자)과 상태. 적용하면 서버가 그 조건으로 목록을 돌려준다. */
export function AccountFilterBar({
  value,
  disabled,
  onApply,
}: {
  value: AccountFilterValue;
  disabled?: boolean;
  onApply: (next: AccountFilterValue) => void;
}) {
  const [q, setQ] = useState(value.q);
  const [state, setState] = useState<AccountState | "">(value.state);
  const changed = q.trim() !== value.q || state !== value.state;
  return (
    <form
      className="flex flex-wrap items-center gap-2 border-t border-line-soft px-4 py-2.5"
      onSubmit={(e) => {
        e.preventDefault();
        onApply({ q: q.trim().slice(0, 64), state });
      }}
    >
      <input
        aria-label="아이디 검색"
        placeholder="아이디 검색"
        maxLength={64}
        value={q}
        disabled={disabled}
        onChange={(e) => setQ(e.target.value)}
        className={`${field} w-40`}
      />
      <select aria-label="상태" value={state} disabled={disabled} onChange={(e) => setState(e.target.value as AccountState | "")} className={field}>
        <option value="">모든 상태</option>
        {(Object.keys(ACCOUNT_STATE) as AccountState[]).map((k) => (
          <option key={k} value={k}>
            {ACCOUNT_STATE[k].label}
          </option>
        ))}
      </select>
      <Button size="sm" type="submit" disabled={disabled || !changed}>
        적용
      </Button>
    </form>
  );
}
