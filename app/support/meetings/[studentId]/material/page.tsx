import { AppShell } from "@/components/layout/AppShell";
import { MeetingMaterialView } from "@/components/support/MeetingMaterialView";
import { STUDENTS } from "@/lib/support/students";

export const metadata = { title: "회의자료 · 학생맞춤통합지원" };

export function generateStaticParams() {
  return STUDENTS.map((s) => ({ studentId: s.id }));
}

export default async function MaterialPage({ params }: { params: Promise<{ studentId: string }> }) {
  const { studentId } = await params;
  return (
    <AppShell variant="caseManager" active="사례회의">
      <MeetingMaterialView studentId={studentId} />
    </AppShell>
  );
}
