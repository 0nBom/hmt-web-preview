"use client";

import { useId } from "react";
import { PERMISSION_LABEL } from "@/lib/school/permissions";
import type { Role } from "@/lib/school/types";

/** 계정에 지정할 역할을 체크하는 목록. 고른 역할이 주는 권한은 합집합으로 아래에 보여 준다. */
export function RoleCheckList({
  roles,
  value,
  onChange,
  disabled,
  error,
}: {
  roles: Role[];
  value: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
  error?: string;
}) {
  const id = useId();
  const chosen = roles.filter((r) => value.includes(r.id));
  const permissions = [...new Set(chosen.flatMap((r) => r.permissions))];

  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <p id={`${id}-label`} className="text-[13px] font-semibold text-ink">
          역할
        </p>
        <p className="text-xs text-muted" aria-live="polite">
          {value.length}개 선택
        </p>
      </div>
      <ul
        role="group"
        aria-labelledby={`${id}-label`}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`max-h-[260px] overflow-auto rounded-[12px] border p-1.5 ${error ? "border-danger" : "border-line"}`}
      >
        {roles.map((r) => (
          <li key={r.id}>
            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-2 hover:bg-canvas">
              <input
                type="checkbox"
                checked={value.includes(r.id)}
                disabled={disabled}
                onChange={(e) => onChange(e.target.checked ? [...value, r.id] : value.filter((v) => v !== r.id))}
                className="mt-0.5 size-4 shrink-0 accent-brand"
              />
              <span className="min-w-0">
                <span className="block text-[13px] font-semibold text-ink">
                  {r.name} <span className="font-normal text-muted">· 권한 {r.permissions.length}개</span>
                </span>
                {r.description ? <span className="block text-xs leading-[17px] text-muted">{r.description}</span> : null}
              </span>
            </label>
          </li>
        ))}
      </ul>
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-xs text-danger">
          {error}
        </p>
      ) : null}
      {permissions.length > 0 ? (
        <div className="mt-2.5 rounded-[10px] bg-canvas px-3 py-2.5">
          <p className="text-xs font-semibold text-ink-2">이 계정이 갖게 되는 권한 {permissions.length}개</p>
          <ul className="mt-1.5 flex flex-wrap gap-1">
            {permissions.map((p) => (
              <li key={p} className="rounded-md bg-surface px-1.5 py-0.5 text-[11px] text-ink-2">
                {PERMISSION_LABEL[p]}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
