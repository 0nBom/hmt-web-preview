import { AppShell } from "@/components/layout/AppShell";
import { SecureRosterWorkspace } from "@/components/roster/SecureRosterWorkspace";

export const metadata = { title: "학생 명단 · 학생맞춤통합지원" };

export default function StudentRosterPage() {
  return (
    <AppShell>
      <SecureRosterWorkspace />
    </AppShell>
  );
}
