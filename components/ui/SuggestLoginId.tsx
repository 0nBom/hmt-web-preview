"use client";

import { useState } from "react";
import { Wand2 } from "lucide-react";
import { describeError } from "@/lib/api/errors";
import type { LoginIdSuggestion } from "@/lib/api/types";

/** 아이디 입력칸 옆의 "추천" 버튼. 서버가 준 후보를 칸에 채워 준다(발급 전에는 예약되지 않는다). */
export function SuggestLoginId({ fetchSuggestion, onPick, disabled }: { fetchSuggestion: () => Promise<LoginIdSuggestion>; onPick: (id: string) => void; disabled?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="flex items-center gap-2">
      {error ? <span role="alert" className="text-xs text-danger">{error}</span> : null}
      <button
        type="button"
        disabled={disabled || busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            onPick((await fetchSuggestion()).suggested_login_id);
          } catch (e) {
            setError(describeError(e).title);
          } finally {
            setBusy(false);
          }
        }}
        className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold text-brand hover:bg-brand-soft disabled:opacity-50"
      >
        <Wand2 aria-hidden className="size-3.5" />
        {busy ? "찾는 중…" : "아이디 추천"}
      </button>
    </span>
  );
}
