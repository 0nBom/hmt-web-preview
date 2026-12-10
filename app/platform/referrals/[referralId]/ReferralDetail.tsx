"use client";

import Link from "next/link";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { ReferralSheet } from "@/components/support/ReferralSheet";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { confirmReferral, downloadReceivedReferral, fetchReferralDetail, type ReferralPrefill, type ReferralPayload, type ReferralStatus } from "@/lib/api/referrals";
import { Badge } from "@/components/ui/Badge";
import { describeError, type DescribedError } from "@/lib/api/errors";

type View = { status: "closed" | "loading" } | { status: "open"; form: ReferralPrefill & ReferralPayload; state: ReferralStatus; confirmedAt: string | null; submittedAt: string | null } | { status: "error"; error: DescribedError };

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

  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState<DescribedError | null>(null);
  async function confirm() {
    if (confirming || view.status !== "open") return;
    setConfirming(true);
    setConfirmError(null);
    try {
      const receipt = await confirmReferral(id);
      setView((v) => (v.status === "open" ? { ...v, state: "CONFIRMED", confirmedAt: receipt.confirmed_at ?? new Date().toISOString() } : v));
    } catch (e) {
      setConfirmError(describeError(e));
    } finally {
      setConfirming(false);
    }
  }

  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState<DescribedError | null>(null);
  async function savePdf() {
    if (pdfBusy) return;
    setPdfBusy(true);
    setPdfError(null);
    try {
      const blob = await downloadReceivedReferral(id);
      if (blob.type.split(";")[0] !== "application/pdf" || !blob.size) {
        setPdfError({ title: "PDF를 받지 못했어요", message: "서버에서 PDF 파일을 돌려주지 않았어요. 인쇄에서 PDF로 저장할 수도 있어요." });
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "학생맞춤통합지원 연계 의뢰서.pdf";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setPdfError(describeError(e));
    } finally {
      setPdfBusy(false);
    }
  }

  async function open() {
    const request = ++generation.current;
    setView({ status: "loading" });
    try {
      const detail = await fetchReferralDetail(id);
      if (request === generation.current) setView({ status: "open", form: detail.form, state: detail.status ?? (detail.confirmed_at ? "CONFIRMED" : "REQUESTED"), confirmedAt: detail.confirmed_at ?? null, submittedAt: detail.submitted_at ?? null });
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
    {view.status === "open" && <div className="flex flex-wrap items-center gap-3 print:hidden">
      {view.state === "CONFIRMED"
        ? <><Badge tone="brand">확인 완료</Badge>{view.confirmedAt ? <span className="text-sm text-muted"><time dateTime={view.confirmedAt}>{new Date(view.confirmedAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })}</time> 확인</span> : null}</>
        : <><Badge tone="warn">접수 요청</Badge><Button variant="primary" disabled={confirming} onClick={confirm}>{confirming ? "확인하는 중…" : "접수 확인"}</Button></>}
      <span className="ml-auto flex gap-2">
        <Button disabled={pdfBusy} onClick={() => void savePdf()}>{pdfBusy ? "PDF 받는 중…" : "PDF 저장"}</Button>
        <Button onClick={() => window.print()}>인쇄</Button>
      </span>
    </div>}
    {view.status === "open" && pdfError && <Notice tone="error" title={pdfError.title}>{pdfError.message}</Notice>}
    {view.status === "open" && confirmError && <Notice tone="error" title={confirmError.title}>{confirmError.message}</Notice>}
    {view.status === "open" && <ReferralSheet prefill={view.form} value={view.form} submittedAt={view.submittedAt} />}
  </>;
}
