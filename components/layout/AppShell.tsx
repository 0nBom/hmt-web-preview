import { Sidebar, type SidebarVariant } from "./Sidebar";

export function AppShell({
  variant,
  active,
  children,
}: {
  variant?: SidebarVariant;
  active?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      <Sidebar variant={variant} active={active} />
      <main className="min-w-0 flex-1 px-8 pb-12 pt-[26px] print:p-0">
        <div className="mx-auto flex max-w-[1075px] flex-col gap-5">{children}</div>
      </main>
    </div>
  );
}
