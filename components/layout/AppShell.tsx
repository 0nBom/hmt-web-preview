"use client";

import { Suspense, useEffect, useState } from "react";
import { Menu } from "lucide-react";
import { Sidebar } from "./Sidebar";

/** 넓은 화면(lg 이상)에서는 왼쪽 고정 사이드바, 좁은 화면에서는 위쪽 막대의 메뉴 버튼으로 여는 서랍. */
export function AppShell({ children }: { children: React.ReactNode }) {
  // usePathname()은 동적 경로에서 Suspense 없이 쓰면 빌드가 막혀서 쓰지 않는다.
  // 서랍은 메뉴를 눌러 이동할 때(onNavigate)·Esc로 닫고, 화면이 바뀌면 AppShell이 새로 그려져 닫힌 상태로 시작한다.
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="flex min-h-screen">
      <Suspense fallback={<aside aria-hidden className="hidden w-[221px] shrink-0 border-r border-line bg-surface print:hidden lg:block" />}>
        <Sidebar open={open} onNavigate={() => setOpen(false)} />
      </Suspense>
      {open ? <div aria-hidden className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} /> : null}
      <div className="min-w-0 flex-1">
        <div className="sticky top-0 z-20 flex h-12 items-center gap-2 border-b border-line bg-surface px-3 print:hidden lg:hidden">
          <button
            type="button"
            aria-label="메뉴 열기"
            aria-expanded={open}
            aria-controls="app-sidebar"
            onClick={() => setOpen(true)}
            className="flex size-10 items-center justify-center rounded-[10px] text-ink hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand"
          >
            <Menu aria-hidden className="size-5" />
          </button>
          <span className="text-sm font-bold text-ink">학생맞춤통합지원</span>
        </div>
        <main className="px-4 pb-12 pt-5 sm:px-8 sm:pt-[26px] print:p-0">
          <div className="mx-auto flex max-w-[1075px] flex-col gap-5">{children}</div>
        </main>
      </div>
    </div>
  );
}
