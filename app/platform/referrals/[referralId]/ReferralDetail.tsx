"use client";

import Link from "next/link";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { ReferralSheet } from "@/components/support/ReferralSheet";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { fetchReferralDetail, type ReferralPrefill, type ReferralPayload } from "@/lib/api/referrals";
import { describeError, type DescribedError } from "@/lib/api/errors";

type View = { status: "closed" | "loading" } | { status: "open"; form: ReferralPrefill & ReferralPayload } | { status: "error"; error: DescribedError };

export function ReferralDetail({ id }: { id: string }) {
  const [view, setView] = useState<View>({ status: "closed" });
  const generation = useRef(0);
  const clear = useCallback(() => {
    generation.current++;
    setView({ status: "closed" });
  }, []);

  // Next can retain a hidden route; discard the form and invalidate outstanding reads on exit.
  useLayoutEffect(() => {
    window.addEventListener("pagehide", clear);
    return () => { window.removeEventListener("pagehide", clear); clear(); };
  }, [clear]);

  async function open() {
    const request = ++generation.current;
    setView({ status: "loading" });
    try {
      const detail = await fetchReferralDetail(id);
      if (request === generation.current) setView({ status: "open", form: detail.form });
    } catch (e) {
      if (request === generation.current) setView({ status: "error", error: describeError(e) });
    }
  }

  return <>
    <Link href="/platform/referrals" onClick={clear} className="w-fit text-sm font-semibold text-brand print:hidden">← 의뢰함 목록</Link>
    <div className="print:hidden"><PageHeader title="연계 의뢰서 열람" description="열람 버튼을 누르면 제출된 의뢰서를 불러와요. 내용을 수정할 수 없어요." /></div>
    {view.status === "error" && <Notice tone="error" title={view.error.title}>{view.error.message}</Notice>}
    <div className="flex items-center gap-3 print:hidden">
      {view.status === "loading" && <p role="status">의뢰서를 불러오고 있어요…</p>}
      {view.status === "loading" || view.status === "open"
        ? <Button onClick={clear}>{view.status === "loading" ? "열람 취소" : "의뢰서 닫고 내용 지우기"}</Button>
        : <Button variant="primary" onClick={open}>{view.status === "error" ? "다시 열람" : "의뢰서 열람"}</Button>}
    </div>
    {view.status === "open" && <ReferralSheet prefill={view.form} value={view.form} />}
  </>;
}
