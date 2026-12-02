import { AppShell } from "@/components/layout/AppShell";
import { RosterImport } from "@/components/roster/RosterImport";

export const metadata = { title: "교직원 명단 · 학생맞춤통합지원" };

export default function RosterPage() {
  return (
    <AppShell>
      <RosterImport />
    </AppShell>
  );
}
