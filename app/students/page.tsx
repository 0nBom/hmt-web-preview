import { AppShell } from "@/components/layout/AppShell";
import { StudentsPage } from "@/components/students/StudentsPage";

export const metadata = { title: "학생 명단 · 학생맞춤통합지원" };

export default function Page() {
  return (
    <AppShell>
      <StudentsPage />
    </AppShell>
  );
}
