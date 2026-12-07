import { AppShell } from "@/components/layout/AppShell";
import { StudentsView } from "@/components/students/StudentsView";

export const metadata = { title: "우리 반 학생 명단 · 학생맞춤통합지원" };

export default function StudentsPage() {
  return (
    <AppShell>
      <StudentsView />
    </AppShell>
  );
}
