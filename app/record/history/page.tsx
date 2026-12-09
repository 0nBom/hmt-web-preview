import { AppShell } from "@/components/layout/AppShell";
import { MyHistoryView } from "@/components/record/MyHistoryView";

export const metadata = { title: "내 기록 히스토리 · 학생맞춤통합지원" };

export default function MyHistoryPage() {
  return (
    <AppShell>
      <MyHistoryView />
    </AppShell>
  );
}
