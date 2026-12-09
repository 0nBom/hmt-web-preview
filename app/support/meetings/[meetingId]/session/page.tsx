import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { MeetingSessionView } from "@/components/support/MeetingSessionView";
import { LoadingBlock } from "@/components/ui/Skeleton";

export const metadata = { title: "회의 진행 · 학생맞춤통합지원" };

async function Session({ params }: { params: Promise<{ meetingId: string }> }) {
  const { meetingId } = await params;
  return <MeetingSessionView id={meetingId} />;
}

export default function MeetingSessionPage({ params }: { params: Promise<{ meetingId: string }> }) {
  return (
    <AppShell>
      <Suspense fallback={<LoadingBlock label="불러오는 중이에요" variant="list" />}>
        <Session params={params} />
      </Suspense>
    </AppShell>
  );
}
