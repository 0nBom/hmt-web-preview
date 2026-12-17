import { AppShell } from "@/components/layout/AppShell";
import { SchoolSettingsView } from "@/components/school/SchoolSettingsView";

export const metadata = { title: "학교 설정 · 학생맞춤통합지원" };

export default function SchoolSettingsPage() {
  return (
    <AppShell>
      <SchoolSettingsView />
    </AppShell>
  );
}
