import { Suspense } from "react";
import { ReferralDetail } from "./ReferralDetail";

export const metadata = { title: "연계 의뢰서 열람 · 학생맞춤통합지원" };

async function Detail({ params }: { params: Promise<{ referralId: string }> }) {
  const { referralId } = await params;
  return <ReferralDetail key={referralId} id={referralId} />;
}

export default function DetailPage({ params }: { params: Promise<{ referralId: string }> }) {
  return <Suspense fallback={<p role="status">불러오는 중이에요…</p>}><Detail params={params} /></Suspense>;
}
