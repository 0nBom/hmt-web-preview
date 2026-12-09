"use client";

import { useId, useRef } from "react";
import { X, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { fileSizeLabel } from "@/lib/roster/format";

/** Figma 10번의 업로드 카드(아이콘 + 제목·설명 + 올리기 버튼). */
export function FileCard({
  icon: Icon,
  title,
  description,
  accept,
  file,
  error,
  disabled,
  onChange,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  accept: string;
  file: File | null;
  error?: string;
  disabled?: boolean;
  onChange: (file: File | null) => void;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div>
      <div
        className={`flex items-center gap-3 rounded-[14px] border bg-surface px-4 py-3.5 ${error ? "border-danger" : "border-line"}`}
      >
        <Icon aria-hidden className="size-5 shrink-0 text-brand" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink">{title}</p>
          <p id={`${inputId}-desc`} className="truncate text-xs text-muted">
            {file ? `${file.name} · ${fileSizeLabel(file.size)}` : description}
          </p>
        </div>
        {file ? (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange(null)}
            aria-label={`${title} 선택 해제`}
            className="rounded-md p-1.5 text-muted hover:bg-chip focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50"
          >
            <X aria-hidden className="size-4" />
          </button>
        ) : null}
        <Button size="sm" disabled={disabled} onClick={() => inputRef.current?.click()}>
          {file ? "다시 올리기" : "올리기"}
        </Button>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={accept}
          disabled={disabled}
          aria-label={title}
          aria-describedby={`${inputId}-desc`}
          className="sr-only"
          onChange={(e) => {
            const selected = e.currentTarget.files?.[0];
            e.currentTarget.value = "";
            if (selected) onChange(selected);
          }}
        />
      </div>
      {error ? <p className="mt-1 text-xs text-danger">{error}</p> : null}
    </div>
  );
}
