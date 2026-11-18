import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { MeetingDetailView } from "@/components/support/MeetingDetailView";

export const metadata = { title: "사례회의 · 학생맞춤통합지원" };

async function Meeting({ params }: { params: Promise<{ meetingId: string }> }) {
  const { meetingId } = await params;
  return <MeetingDetailView id={meetingId} />;
}

export default function MeetingPage({ params }: { params: Promise<{ meetingId: string }> }) {
  return (
    <AppShell variant="schoolAdmin" active="사례회의">
      <Suspense fallback={<p role="status" className="py-16 text-center text-sm text-muted">불러오는 중이에요…</p>}>
        <Meeting params={params} />
      </Suspense>
    </AppShell>
  );
}
