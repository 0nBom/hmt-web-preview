import { AppShell } from "@/components/layout/AppShell";
import { DetectionsView } from "@/components/support/DetectionsView";

export const metadata = { title: "관찰 통계 · 학생맞춤통합지원" };

export default function StatsPage() {
  return (
    <AppShell variant="schoolAdmin" active="관찰 통계">
      <DetectionsView />
    </AppShell>
  );
}
