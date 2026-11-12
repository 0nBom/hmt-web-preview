import { AppShell } from "@/components/layout/AppShell";
import { RosterImport } from "@/components/roster/RosterImport";

export const metadata = { title: "명렬표 등록 · 학생맞춤통합지원" };

export default function RosterPage() {
  return (
    <AppShell>
      <RosterImport />
    </AppShell>
  );
}
