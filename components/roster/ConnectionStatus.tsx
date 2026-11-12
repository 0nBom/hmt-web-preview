"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/Badge";

type State = "checking" | "ready" | "disabled" | "offline";

/**
 * 로컬 서버 연결 상태. `roster_import_enabled`만 본다 —
 * `ready`는 얼굴 인식 모델 상태라서 명렬표 화면의 연결 판정에 쓰지 않는다.
 */
export function ConnectionStatus() {
  const [state, setState] = useState<State>("checking");

  const check = useCallback(async () => {
    setState("checking");
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      const data = await res.json();
      setState(!data.connected ? "offline" : data.roster_import_enabled ? "ready" : "disabled");
    } catch {
      setState("offline");
    }
  }, []);

  useEffect(() => {
    // 마운트 직후 한 번 확인한다. (check는 첫 await 전에 상태를 바꾸므로 비동기 콜백에서 호출)
    const id = setTimeout(check, 0);
    return () => clearTimeout(id);
  }, [check]);

  const label = {
    checking: "연결 확인 중",
    ready: "로컬 서버 연결됨",
    disabled: "명렬표 등록이 꺼져 있어요",
    offline: "로컬 서버에 연결할 수 없어요",
  }[state];
  const tone = { checking: "neutral", ready: "brand", disabled: "warn", offline: "danger" }[state] as
    | "neutral"
    | "brand"
    | "warn"
    | "danger";

  return (
    <div className="flex items-center gap-2" aria-live="polite">
      <Badge tone={tone}>{label}</Badge>
      <button
        type="button"
        onClick={check}
        aria-label="연결 다시 확인"
        className="rounded-md p-1.5 text-muted hover:bg-chip focus-visible:outline-2 focus-visible:outline-brand"
      >
        <RefreshCw aria-hidden className={`size-4 ${state === "checking" ? "animate-spin" : ""}`} />
      </button>
    </div>
  );
}
