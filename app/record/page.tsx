import { AppShell } from "@/components/layout/AppShell";
import { RecordView } from "@/components/record/RecordView";

export const metadata = { title: "관찰 기록하기 · 학생맞춤통합지원" };

export default function RecordPage() {
  return (
    <AppShell>
      <RecordView />
    </AppShell>
  );
}
