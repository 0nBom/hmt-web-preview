import { Suspense } from "react";
import { Sidebar } from "./Sidebar";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Suspense fallback={<aside aria-hidden className="w-[221px] shrink-0 border-r border-line bg-surface print:hidden" />}>
        <Sidebar />
      </Suspense>
      <main className="min-w-0 flex-1 px-8 pb-12 pt-[26px] print:p-0">
        <div className="mx-auto flex max-w-[1075px] flex-col gap-5">{children}</div>
      </main>
    </div>
  );
}
