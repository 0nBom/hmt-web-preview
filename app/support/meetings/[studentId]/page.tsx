import { AppShell } from "@/components/layout/AppShell";
import { MeetingRunView } from "@/components/support/MeetingRunView";
import { STUDENTS } from "@/lib/support/students";

export const metadata = { title: "사례회의 진행 · 학생맞춤통합지원" };

export function generateStaticParams() {
  return STUDENTS.map((s) => ({ studentId: s.id }));
}

export default async function MeetingPage({ params }: { params: Promise<{ studentId: string }> }) {
  const { studentId } = await params;
  return (
    <AppShell variant="caseManager" active="사례회의">
      <MeetingRunView studentId={studentId} />
    </AppShell>
  );
}
