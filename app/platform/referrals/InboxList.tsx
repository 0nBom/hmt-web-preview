"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchReferralInbox, type ReferralReceipt } from "@/lib/api/referrals";
import { describeError, type DescribedError } from "@/lib/api/errors";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";

export function InboxList() {
  const [rows, setRows] = useState<ReferralReceipt[] | null>(null);
  const [error, setError] = useState<DescribedError | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    fetchReferralInbox().then((receipts) => { if (active) setRows(receipts); }, (e: unknown) => { if (active) setError(describeError(e)); });
    return () => { active = false; setRows(null); setError(null); };
  }, [attempt]);

  if (error) return <div className="space-y-3"><Notice title={error.title} tone="error">{error.message}</Notice><Button onClick={() => { setError(null); setAttempt((n) => n + 1); }}>다시 시도</Button></div>;
  if (!rows) return <p role="status" className="py-16 text-center text-muted">의뢰 목록을 불러오고 있어요…</p>;
  return <Card>
    <CardHeader title="접수 목록" aside={`${rows.length}건`} />
    {rows.length === 0 ? <p className="p-5 text-sm text-muted">접수된 연계 의뢰서가 없어요.</p> : <ul className="divide-y divide-line">
      {rows.map((row) => <li key={row.id}><Link prefetch={false} href={`/platform/referrals/${encodeURIComponent(row.id)}`} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-canvas">
        <span className="font-semibold">{row.school_name}</span><span className="text-sm text-muted"><time dateTime={row.submitted_at}>{new Date(row.submitted_at).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })}</time> 접수 · 상세 보기</span>
      </Link></li>)}
    </ul>}
  </Card>;
}
