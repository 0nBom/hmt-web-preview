"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Notice } from "@/components/ui/Notice";
import { toast } from "@/lib/ui/toast";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { describeError, type DescribedError } from "@/lib/api/errors";
import { downloadReferral, fetchReferralForm, submitReferral, type ReferralPrefill } from "@/lib/api/referrals";
import type { Stage } from "@/lib/support/plan";
import { emptyReferral, missingReferralFields, ReferralSheet } from "./ReferralSheet";

type Props = {
  id: string; /** 회의를 만들 때 적은 사유. 의뢰 사유 및 학교 의견의 초안으로 채운다. */ reason: string; stage: Stage | null; done: boolean; busy: boolean; stageSaved: boolean;
  onBusy: (busy: boolean) => void; saveStage: () => Promise<boolean>;
};

export function MeetingReferral(props: Props) {
  const [open, setOpen] = useState(true);
  const { onBusy } = props;
  useEffect(() => {
    const clear = () => { setOpen(false); onBusy(false); };
    window.addEventListener("pagehide", clear);
    return () => window.removeEventListener("pagehide", clear);
  }, [onBusy]);
  return <Card id="meeting-referral" className="p-[22px]">
    <h2 className="text-[17px] font-bold text-ink">학생맞춤통합지원 연계 의뢰서</h2>
    {open ? <Editor {...props} close={() => setOpen(false)} /> :
      <Button className="mt-3" onClick={() => setOpen(true)}>의뢰서 다시 열기</Button>}
  </Card>;
}

function Editor({ id, reason, stage, done, stageSaved, saveStage, busy, onBusy, close }: Props & { close: () => void }) {
  const [prefill, setPrefill] = useState<ReferralPrefill | null>(null);
  // 회의 사유가 있으면 "의뢰 사유 및 학교 의견"의 초안으로 미리 채운다(고칠 수 있다).
  const [initial] = useState(() => ({ ...emptyReferral(), opinion: reason.trim().slice(0, 2000) }));
  const [value, setValue] = useState(initial);
  const [error, setError] = useState<DescribedError | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [action, setAction] = useState<"pdf" | "send" | null>(null);
  const lock = useRef(false);
  const active = useRef(false);
  const { confirm, dialog } = useConfirm();
  // 의뢰서는 따로 저장되지 않으므로, 쓰다 만 내용이 있으면 새로고침·탭 닫기 전에 경고한다.
  useUnsavedGuard(!!prefill && !submitted && JSON.stringify(value) !== JSON.stringify(initial));
  const missing = missingReferralFields(value);
  if (!stage) missing.unshift("회의 결정 기록에서 지원 단계 선택");

  useEffect(() => {
    const controller = new AbortController();
    active.current = true;
    fetchReferralForm(id, controller.signal).then((form) => {
      if (controller.signal.aborted) return;
      if (form.submitted) setSubmitted(true);
      else setPrefill(form);
    }).catch((e) => { if (!controller.signal.aborted) setError(describeError(e)); });
    return () => { active.current = false; controller.abort(); };
  }, [id, attempt]);

  function clearSent() {
    toast.success("의뢰서를 전송했어요", "관할 교육청에 접수됐어요. 이 회의에서는 다시 전송할 수 없어요.");
    setSubmitted(true);
    setValue(emptyReferral());
    setPrefill(null);
    setError(null);
  }
  async function run(which: "pdf" | "send") {
    if (lock.current || busy || !prefill || submitted) return;
    setError(null);
    if (which === "send") {
      if (missing.length) return;
      const ok = await confirm({
        title: "관할 교육청에 의뢰서를 전송할까요?",
        message: `${!done && !stageSaved ? "현재 회의 결정 기록을 임시 저장한 뒤 " : ""}전송해요. 전송한 내용은 수정할 수 없어요.`,
        confirmLabel: "전송",
      });
      if (!ok || lock.current) return;
    }
    lock.current = true;
    onBusy(true);
    setAction(which);
    try {
      if (which === "send") {
        if (!done && !stageSaved && !(await saveStage())) {
          if (active.current) setError({ title: "의뢰서를 전송하지 않았어요", message: "회의 결정 저장 오류를 확인해 주세요. 의뢰서 입력 내용은 남아 있어요." });
          return;
        }
        if (!active.current) return;
        try {
          const receipt = await submitReferral(id, value);
          if (!receipt?.id || !receipt.submitted_at) throw new Error("Missing referral receipt");
        } catch (e) {
          // A lost response or another sender may already have created the one immutable referral.
          if (!active.current || !(await fetchReferralForm(id).catch(() => null))?.submitted) throw e;
        }
        if (active.current) clearSent();
      } else {
        const { blob } = await downloadReferral(id, value);
        if (!active.current) return;
        if (blob.type.split(";")[0] !== "application/pdf" || !blob.size) {
          setError({ title: "PDF를 받지 못했어요", message: "서버에서 PDF 파일을 돌려주지 않았어요. 인쇄에서 PDF로 저장할 수도 있어요." });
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
      }
    } catch (e) {
      if (active.current) setError(describeError(e));
    } finally {
      lock.current = false;
      // A cached route retains both states even when its effects are disconnected.
      setAction(null);
      onBusy(false);
    }
  }

  const disabled = !!action || busy;
  return <div className="mt-3 space-y-4">
    {dialog}
    {submitted ? <Notice tone="success" title="관할 교육청에 접수된 의뢰서예요">이 회의에서는 다시 전송할 수 없어요.</Notice> : null}
    {!submitted && !prefill && !error ? <p role="status" className="text-sm text-muted">학교와 학생 정보를 불러오는 중이에요…</p> : null}
    {prefill ? <>
      <p className="text-sm text-muted">학교·학생 정보는 서버에서 가져왔어요. 작성 중인 의뢰서는 따로 저장되지 않아요. PDF 다운로드와 인쇄만으로는 전송되지 않아요.</p>
      <fieldset disabled={disabled} className="min-w-0 border-0 p-0"><ReferralSheet prefill={prefill} value={value} onChange={setValue} /></fieldset>
      <div aria-live="polite" className="text-sm print:hidden">
        {missing.length > 0 && <><p className="font-bold">전송하려면 다음 항목을 작성하거나 선택해 주세요.</p>
          <ul className="list-disc pl-5">{missing.map(label => <li key={label}>{label}</li>)}</ul></>}
      </div>
    </> : null}
    {error ? <Notice tone="error" title={error.title}>{error.message}</Notice> : null}
    <div className="flex flex-wrap gap-2">
      {prefill ? <>
        <Button disabled={disabled} onClick={() => void run("pdf")}>{action === "pdf" ? "PDF 받는 중…" : "PDF 다운로드"}</Button>
        <Button disabled={disabled} onClick={() => window.print()}>인쇄 / PDF로 저장</Button>
        <Button disabled={disabled || missing.length > 0} variant="primary" onClick={() => void run("send")}>{action === "send" ? "전송 중…" : "관할 교육청에 전송"}</Button>
      </> : !submitted && error ? <Button onClick={() => { setError(null); setAttempt(a => a + 1); }}>다시 불러오기</Button> : null}
      <Button disabled={disabled} onClick={close}>{prefill ? "입력 내용 지우고 닫기" : "닫기"}</Button>
    </div>
  </div>;
}
