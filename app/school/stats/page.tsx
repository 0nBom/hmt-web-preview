import { AppShell } from "@/components/layout/AppShell";
import { StatsView } from "@/components/stats/StatsView";

export const metadata = { title: "관찰 통계 · 학생맞춤통합지원" };

export default function StatsPage() {
  return (
    <AppShell variant="schoolAdmin" active="관찰 통계">
      <StatsView />
    </AppShell>
  );
}
