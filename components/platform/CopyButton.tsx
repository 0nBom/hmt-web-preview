"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** 값을 클립보드에 복사한다. 복사 결과는 버튼 옆 텍스트로 알려 준다(스크린 리더에도 읽힘). */
export function CopyButton({ value, label }: { value: string; label: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setState("done");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 2000);
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={copy}
        aria-label={`${label} 복사`}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-ink hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand"
      >
        {state === "done" ? <Check aria-hidden className="size-3.5 text-brand" /> : <Copy aria-hidden className="size-3.5" />}
        복사
      </button>
      <span role="status" className={`text-xs ${state === "failed" ? "text-danger" : "text-brand-dark"}`}>
        {state === "done" ? "복사했어요" : state === "failed" ? "복사하지 못했어요. 직접 선택해 복사해 주세요" : ""}
      </span>
    </span>
  );
}
