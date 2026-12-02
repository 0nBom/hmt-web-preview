"use client";

import { useEffect, useId, useRef } from "react";
import { PERMISSION_GROUPS, type PermissionId } from "@/lib/school/permissions";

function GroupCheckbox({
  checked,
  indeterminate,
  label,
  onChange,
  disabled,
}: {
  checked: boolean;
  indeterminate: boolean;
  label: string;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <label className="flex items-center gap-2 text-xs text-muted">
      <input
        ref={ref}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 accent-brand"
      />
      {label}
    </label>
  );
}

/** 권한 체크박스(그룹별 전체 선택 포함). 값은 선택한 권한 id 목록이다. */
export function PermissionPicker({
  value,
  onChange,
  disabled,
  error,
}: {
  value: PermissionId[];
  onChange: (next: PermissionId[]) => void;
  disabled?: boolean;
  error?: string;
}) {
  const id = useId();
  const selected = new Set<string>(value);

  const toggle = (permission: PermissionId, on: boolean) =>
    onChange(
      PERMISSION_GROUPS.flatMap((g) => g.permissions.map((p) => p.id)).filter((p) =>
        p === permission ? on : selected.has(p),
      ),
    );

  const setGroup = (ids: PermissionId[], on: boolean) =>
    onChange(
      PERMISSION_GROUPS.flatMap((g) => g.permissions.map((p) => p.id)).filter((p) =>
        ids.includes(p) ? on : selected.has(p),
      ),
    );

  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <p id={`${id}-label`} className="text-[13px] font-semibold text-ink">
          권한
        </p>
        <p className="text-xs text-muted" aria-live="polite">
          {value.length}개 선택
        </p>
      </div>
      <div
        role="group"
        aria-labelledby={`${id}-label`}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`space-y-3 rounded-[12px] border p-3 ${error ? "border-danger" : "border-line"}`}
      >
        {PERMISSION_GROUPS.map((group) => {
          const ids = group.permissions.map((p) => p.id) as PermissionId[];
          const count = ids.filter((p) => selected.has(p)).length;
          return (
            <fieldset key={group.id} className="min-w-0">
              <legend className="sr-only">{group.label}</legend>
              <div className="flex items-center justify-between border-b border-line-soft pb-1.5">
                <p className="text-[13px] font-bold text-ink">{group.label}</p>
                <GroupCheckbox
                  label="전체"
                  checked={count === ids.length}
                  indeterminate={count > 0 && count < ids.length}
                  onChange={(on) => setGroup(ids, on)}
                  disabled={disabled}
                />
              </div>
              <ul className="mt-1.5 space-y-1">
                {group.permissions.map((p) => (
                  <li key={p.id}>
                    <label className="flex cursor-pointer items-start gap-2.5 rounded-lg px-1.5 py-1.5 hover:bg-canvas">
                      <input
                        type="checkbox"
                        checked={selected.has(p.id)}
                        disabled={disabled}
                        onChange={(e) => toggle(p.id, e.target.checked)}
                        className="mt-0.5 size-4 shrink-0 accent-brand"
                      />
                      <span>
                        <span className="block text-[13px] font-semibold text-ink">{p.label}</span>
                        <span className="block text-xs leading-[17px] text-muted">{p.description}</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </fieldset>
          );
        })}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
