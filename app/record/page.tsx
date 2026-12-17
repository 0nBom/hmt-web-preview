import { AppShell } from "@/components/layout/AppShell";
import { RecordPage } from "@/components/record/RecordPage";

export const metadata = { title: "관찰 기록하기 · 학생맞춤통합지원" };

export default function Page() {
  return (
    <AppShell>
      <RecordPage />
    </AppShell>
  );
}
