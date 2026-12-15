"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";
import { NOTICE_ICON, NOTICE_TONE } from "./Notice";
import { dismissToast, getServerToasts, getToasts, subscribeToasts, type ToastItem, type ToastTone } from "@/lib/ui/toast";

/** 톤별로 떠 있는 시간(ms). 오류는 사용자가 닫을 때까지 남긴다(읽는 속도와 상관없이 놓치지 않도록). */
const DURATION: Record<ToastTone, number | null> = { success: 4000, info: 5000, warn: 8000, error: null };

/** 루트 레이아웃에 한 번만 둔다. 화면 오른쪽 아래에 토스트를 쌓아 보여 준다. */
export function Toaster() {
  const items = useSyncExternalStore(subscribeToasts, getToasts, getServerToasts);
  return (
    <div
      role="region"
      aria-label="알림"
      className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2 print:hidden"
    >
      {items.map((t) => <ToastCard key={t.id} item={t} />)}
    </div>
  );
}

function ToastCard({ item }: { item: ToastItem }) {
  const [paused, setPaused] = useState(false);
  const remaining = useRef(DURATION[item.tone] ?? 0);
  const startedAt = useRef(0);

  // 마우스를 올리거나 포커스가 있는 동안은 멈추고, 떠나면 남은 시간만큼 다시 센다.
  useEffect(() => {
    if (paused || DURATION[item.tone] === null) return;
    startedAt.current = Date.now();
    const timer = setTimeout(() => dismissToast(item.id), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current = Math.max(1000, remaining.current - (Date.now() - startedAt.current));
    };
  }, [paused, item.id, item.tone]);

  const Icon = NOTICE_ICON[item.tone];
  return (
    <div
      role={item.tone === "error" ? "alert" : "status"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={`toast-in pointer-events-auto flex items-start gap-3 rounded-[14px] py-3 pl-4 pr-2 text-[13px] leading-[19px] shadow-lg ring-1 ring-black/10 ${NOTICE_TONE[item.tone]}`}
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-bold">{item.title}</p>
        {item.message ? <p className="mt-0.5 whitespace-pre-line break-words">{item.message}</p> : null}
      </div>
      <button
        type="button"
        aria-label="알림 닫기"
        onClick={() => dismissToast(item.id)}
        className="flex size-7 shrink-0 items-center justify-center rounded-lg hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-current"
      >
        <X aria-hidden className="size-4" />
      </button>
    </div>
  );
}
