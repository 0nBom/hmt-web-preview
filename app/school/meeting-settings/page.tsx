import { AppShell } from "@/components/layout/AppShell";
import { MeetingSettingsView } from "@/components/support/MeetingSettingsView";

export const metadata = { title: "회의 설정 · 학생맞춤통합지원" };

export default function MeetingSettingsPage() {
  return (
    <AppShell>
      <MeetingSettingsView />
    </AppShell>
  );
}
