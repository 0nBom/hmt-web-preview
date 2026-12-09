import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { StudentObservationsView } from "@/components/students/StudentObservationsView";
import { LoadingBlock } from "@/components/ui/Skeleton";

export const metadata = { title: "학생 관찰 기록 · 학생맞춤통합지원" };

async function Records({ params }: { params: Promise<{ studentId: string }> }) {
  const { studentId } = await params;
  return <StudentObservationsView studentId={studentId} />;
}

export default function StudentObservationsPage({ params }: { params: Promise<{ studentId: string }> }) {
  return (
    <AppShell>
      <Suspense fallback={<LoadingBlock label="불러오는 중이에요" variant="list" />}>
        <Records params={params} />
      </Suspense>
    </AppShell>
  );
}
