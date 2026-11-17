import { AppShell } from "@/components/layout/AppShell";
import { MeetingsView } from "@/components/support/MeetingsView";

export const metadata = { title: "사례회의 · 학생맞춤통합지원" };

export default function MeetingsPage() {
  return (
    <AppShell variant="caseManager" active="사례회의">
      <MeetingsView />
    </AppShell>
  );
}
