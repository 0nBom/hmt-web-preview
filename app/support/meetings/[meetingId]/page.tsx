import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { MeetingDetailView } from "@/components/support/MeetingDetailView";
import { LoadingBlock } from "@/components/ui/Skeleton";

export const metadata = { title: "사례회의 · 학생맞춤통합지원" };

async function Meeting({ params }: { params: Promise<{ meetingId: string }> }) {
  const { meetingId } = await params;
  return <MeetingDetailView id={meetingId} />;
}

export default function MeetingPage({ params }: { params: Promise<{ meetingId: string }> }) {
  return (
    <AppShell>
      <Suspense fallback={<LoadingBlock label="불러오는 중이에요" variant="list" />}>
        <Meeting params={params} />
      </Suspense>
    </AppShell>
  );
}
