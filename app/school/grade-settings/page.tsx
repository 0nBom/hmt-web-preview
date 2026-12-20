import { AppShell } from "@/components/layout/AppShell";
import { GradeSettingsView } from "@/components/school/GradeSettingsView";

export const metadata = { title: "학년별 색상 설정 · 학생맞춤통합지원" };

export default function GradeSettingsPage() {
  return (
    <AppShell>
      <GradeSettingsView />
    </AppShell>
  );
}
