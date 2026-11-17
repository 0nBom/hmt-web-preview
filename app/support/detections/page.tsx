import { AppShell } from "@/components/layout/AppShell";
import { DetectionsView } from "@/components/support/DetectionsView";

export const metadata = { title: "감지 학생 통계 · 학생맞춤통합지원" };

export default function DetectionsPage() {
  return (
    <AppShell variant="caseManager" active="감지 통계">
      <DetectionsView />
    </AppShell>
  );
}
