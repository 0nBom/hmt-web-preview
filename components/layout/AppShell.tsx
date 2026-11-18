import { Sidebar } from "./Sidebar";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="min-w-0 flex-1 px-8 pb-12 pt-[26px]">
        <div className="mx-auto flex max-w-[1075px] flex-col gap-5">{children}</div>
      </main>
    </div>
  );
}
