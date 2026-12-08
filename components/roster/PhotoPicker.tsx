"use client";

import { useRef } from "react";
import { Images, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import type { PhotoMatch } from "@/lib/roster/photos";

/** 학생 사진(선택). 파일 이름으로 학생과 이어서 명단과 함께 올린다. */
export function PhotoPicker({ files, match, disabled, preparing, total, onChange }: { files: File[]; match: PhotoMatch; disabled?: boolean; preparing?: boolean; total: number; onChange: (files: File[]) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const problems = [...match.unmatched.map((n) => `${n}: 명단의 어느 학생과도 이어지지 않아 올리지 않아요.`), ...match.duplicated.map((n) => `${n}: 같은 학생의 사진이 이미 있어 올리지 않아요.`)];
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3 rounded-[14px] border border-line bg-surface px-4 py-3.5">
        <Images aria-hidden className="size-5 shrink-0 text-brand" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink">학생 사진 (선택)</p>
          <p className="text-xs leading-[18px] text-muted">
            {files.length > 0 ? `${files.length}장 선택 · ${match.byLine.size}명과 이어졌어요${total > 0 ? ` (명단 ${total}명)` : ""}` : "파일 이름을 학번(예: 20312), 1-2-12 또는 이름으로 지으면 학생과 이어져요. PNG·JPEG, 올릴 때 자동으로 줄여요."}
          </p>
        </div>
        {files.length > 0 ? (
          <button type="button" disabled={disabled} aria-label="사진 선택 해제" onClick={() => { if (ref.current) ref.current.value = ""; onChange([]); }} className="rounded-md p-1.5 text-muted hover:bg-chip disabled:opacity-50">
            <X aria-hidden className="size-4" />
          </button>
        ) : null}
        <Button size="sm" disabled={disabled} onClick={() => ref.current?.click()}>{files.length > 0 ? "다시 고르기" : "사진 고르기"}</Button>
        <input ref={ref} type="file" multiple accept="image/png,image/jpeg,image/webp" aria-label="학생 사진" className="sr-only" disabled={disabled} onChange={(e) => onChange(Array.from(e.target.files ?? []))} />
      </div>
      {preparing ? <p role="status" className="text-xs text-muted">사진을 줄이는 중이에요…</p> : null}
      {problems.length > 0 ? (
        <Notice tone="warn" title={`사진 ${problems.length}장은 올리지 않아요`}>
          {problems.slice(0, 6).join("\n")}
          {problems.length > 6 ? `\n…외 ${problems.length - 6}장` : ""}
        </Notice>
      ) : null}
    </div>
  );
}
