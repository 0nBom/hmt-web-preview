import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { MeetingSessionView } from "@/components/support/MeetingSessionView";

export const metadata = { title: "회의 진행 · 학생맞춤통합지원" };

async function Session({ params }: { params: Promise<{ meetingId: string }> }) {
  const { meetingId } = await params;
  return <MeetingSessionView id={meetingId} />;
}

export default function MeetingSessionPage({ params }: { params: Promise<{ meetingId: string }> }) {
  return (
    <AppShell>
      <Suspense fallback={<p role="status" className="py-16 text-center text-sm text-muted">불러오는 중이에요…</p>}>
        <Session params={params} />
      </Suspense>
    </AppShell>
  );
}
