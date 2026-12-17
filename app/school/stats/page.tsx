import { AppShell } from "@/components/layout/AppShell";
import { StatsAndMeetingsView } from "@/components/support/StatsAndMeetingsView";

export const metadata = { title: "통계·사례회의 · 학생맞춤통합지원" };

export default function StatsPage() {
  return (
    <AppShell>
      <StatsAndMeetingsView />
    </AppShell>
  );
}
