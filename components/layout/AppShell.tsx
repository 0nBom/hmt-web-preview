"use client";

import { Suspense, useEffect, useState, useSyncExternalStore, type CSSProperties } from "react";
import { Menu, PanelLeftOpen } from "lucide-react";
import { commitWidth, getServerWidth, getWidth, resetWidth, setLiveWidth, subscribeWidth } from "@/lib/ui/sidebarWidth";
import { Sidebar } from "./Sidebar";

const KEY = "hmt.sidebar.collapsed";
const listeners = new Set<() => void>();
const readCollapsed = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
function setCollapsed(value: boolean) {
  try {
    localStorage.setItem(KEY, value ? "1" : "0");
  } catch {
    // 저장하지 못해도 이번 화면에서는 바뀐다.
  }
  listeners.forEach((fn) => fn());
}

/** 넓은 화면(lg 이상)에서는 왼쪽 고정 사이드바(접었다 펼 수 있고 브라우저에 기억한다), 좁은 화면에서는 위쪽 막대의 메뉴 버튼으로 여는 서랍. */
export function AppShell({ children }: { children: React.ReactNode }) {
  // usePathname()은 동적 경로에서 Suspense 없이 쓰면 빌드가 막혀서 쓰지 않는다.
  // 서랍은 메뉴를 눌러 이동할 때(onNavigate)·Esc로 닫고, 화면이 바뀌면 AppShell이 새로 그려져 닫힌 상태로 시작한다.
  const [open, setOpen] = useState(false);
  // 서버 렌더링에서는 펼친 상태로 시작하고, 브라우저에서 저장된 값을 읽는다.
  const collapsed = useSyncExternalStore(subscribe, readCollapsed, () => false);
  const width = useSyncExternalStore(subscribeWidth, getWidth, getServerWidth);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="flex min-h-screen" style={{ "--sidebar-w": `${width}px` } as CSSProperties}>
      <Suspense fallback={<aside aria-hidden className="hidden w-(--sidebar-w) shrink-0 border-r border-line bg-surface print:hidden lg:block" />}>
        <Sidebar open={open} collapsed={collapsed} width={width} onResize={setLiveWidth} onResizeEnd={commitWidth} onResizeReset={resetWidth} onCollapse={() => setCollapsed(true)} onNavigate={() => setOpen(false)} />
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
            className="flex size-10 items-center justify-center rounded-[10px] text-ink hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand lg:hidden"
          >
            <Menu aria-hidden className="size-5" />
          </button>
          <span className="text-sm font-bold text-ink">학생맞춤통합지원</span>
        </div>
        {collapsed ? (
          <button
            type="button"
            aria-label="사이드바 펼치기"
            onClick={() => setCollapsed(false)}
            className="fixed left-3 top-3 z-20 hidden size-10 items-center justify-center rounded-[10px] border border-line bg-surface text-ink shadow-sm hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand print:hidden lg:flex"
          >
            <PanelLeftOpen aria-hidden className="size-5" />
          </button>
        ) : null}
        <main className={`px-4 pb-12 pt-5 sm:px-8 sm:pt-[26px] print:p-0 ${collapsed ? "lg:pl-16" : ""}`}>
          <div className="mx-auto flex max-w-[1075px] flex-col gap-5 [&:has(>.wide-page)]:max-w-none">{children}</div>
        </main>
      </div>
    </div>
  );
}
