import { AppShell } from "@/components/layout/AppShell";
import { EducationStatsView } from "@/components/platform/EducationStatsView";

export const metadata = { title: "관찰 통계 · 학생맞춤통합지원" };

export default function EducationStatsPage() {
  return (
    <AppShell>
      <EducationStatsView />
    </AppShell>
  );
}
