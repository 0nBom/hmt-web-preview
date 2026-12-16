"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Notice } from "@/components/ui/Notice";
import { toast } from "@/lib/ui/toast";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { describeError, type DescribedError } from "@/lib/api/errors";
import { ApiError } from "@/lib/api/http";
import { downloadReferral, fetchReferralDraft, fetchReferralForm, saveReferralDraft, submitReferral, type ReferralPrefill } from "@/lib/api/referrals";
import type { Stage } from "@/lib/support/plan";
import { emptyReferral, missingReferralFields, ReferralSheet } from "./ReferralSheet";

type Props = {
  id: string; /** 회의를 만들 때 적은 사유. 의뢰 사유 및 학교 의견의 초안으로 채운다. */ reason: string; stage: Stage | null; done: boolean; busy: boolean; stageSaved: boolean;
  onBusy: (busy: boolean) => void; saveStage: () => Promise<boolean>;
  /** 의뢰서 전송이 끝난 뒤 회의를 종료(확정)한다. 실패하면 false. */ endMeeting: () => Promise<boolean>;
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

function Editor({ id, reason, stage, done, stageSaved, saveStage, endMeeting, busy, onBusy, close }: Props & { close: () => void }) {
  const [prefill, setPrefill] = useState<ReferralPrefill | null>(null);
  // 회의 사유가 있으면 "의뢰 사유 및 학교 의견"의 초안으로 미리 채운다(고칠 수 있다).
  const [initial] = useState(() => ({ ...emptyReferral(), opinion: reason.trim().slice(0, 2000) }));
  const [value, setValue] = useState(initial);
  // 임시 저장: 서버가 준 version과, 마지막으로 저장(또는 불러온) 내용. 둘이 다르면 저장하지 않은 변경이다.
  const [draftVersion, setDraftVersion] = useState(0);
  const [baseline, setBaseline] = useState(() => JSON.stringify(initial));
  const [savingDraft, setSavingDraft] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [error, setError] = useState<DescribedError | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [action, setAction] = useState<"pdf" | "send" | null>(null);
  const lock = useRef(false);
  const active = useRef(false);
  const { confirm, dialog } = useConfirm();
  // 임시 저장하지 않은 내용이 있으면 새로고침·탭 닫기 전에 경고한다.
  const dirty = JSON.stringify(value) !== baseline;
  useUnsavedGuard(!!prefill && !submitted && dirty);
  const missing = missingReferralFields(value);
  if (!stage) missing.unshift("회의 결정 기록에서 지원 단계 선택");

  useEffect(() => {
    const controller = new AbortController();
    active.current = true;
    Promise.all([fetchReferralForm(id, controller.signal), fetchReferralDraft(id, controller.signal)]).then(([form, draft]) => {
      if (controller.signal.aborted) return;
      if (form.submitted) {
        setSubmitted(true);
        return;
      }
      // 임시 저장본이 있으면 그것으로 시작하고, 없으면 회의 사유로 채운 초안으로 시작한다.
      if (draft.form) {
        const restored = { ...emptyReferral(), ...draft.form };
        setValue(restored);
        setBaseline(JSON.stringify(restored));
      }
      setDraftVersion(draft.version);
      setPrefill(form);
    }).catch((e) => { if (!controller.signal.aborted) setError(describeError(e)); });
    return () => { active.current = false; controller.abort(); };
  }, [id, attempt]);

  function clearSent(ending: boolean) {
    toast.success("의뢰서를 전송했어요", `관할 교육청에 접수됐어요. 이 회의에서는 다시 전송할 수 없어요.${ending ? " 이어서 회의를 종료해요." : ""}`);
    setSubmitted(true);
    setValue(emptyReferral());
    setPrefill(null);
    setError(null);
  }
  async function saveDraft() {
    if (lock.current || savingDraft || !prefill || submitted) return;
    setSavingDraft(true);
    setError(null);
    setConflict(false);
    const sending = value;
    try {
      const saved = await saveReferralDraft(id, draftVersion, sending);
      if (!active.current) return;
      setDraftVersion(saved.version);
      setBaseline(JSON.stringify(sending));
      toast.success("임시 저장했어요", "같은 학교 관리자가 이어서 작성할 수 있어요. 아직 교육청에는 전송되지 않았어요.");
    } catch (e) {
      if (!active.current) return;
      if (e instanceof ApiError && e.status === 409) setConflict(true);
      else setError(describeError(e));
    } finally {
      setSavingDraft(false);
    }
  }
  /** 다른 곳에서 먼저 저장했을 때: 서버의 최신 임시 저장본으로 바꾼다(지금 입력한 내용은 사라진다). */
  async function loadLatestDraft() {
    setError(null);
    try {
      const draft = await fetchReferralDraft(id);
      if (!active.current) return;
      const next = draft.form ? { ...emptyReferral(), ...draft.form } : initial;
      setValue(next);
      setBaseline(JSON.stringify(next));
      setDraftVersion(draft.version);
      setConflict(false);
    } catch (e) {
      if (active.current) setError(describeError(e));
    }
  }
  async function run(which: "pdf" | "send") {
    if (lock.current || busy || !prefill || submitted) return;
    setError(null);
    if (which === "send") {
      if (missing.length) return;
      const ok = await confirm({
        title: "관할 교육청에 의뢰서를 전송할까요?",
        message: `${!done && !stageSaved ? "현재 회의 결정 기록을 임시 저장한 뒤 " : ""}전송해요. 전송한 내용은 수정할 수 없어요.${done ? "" : " 전송이 끝나면 회의도 함께 종료(확정)돼요."}`,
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
        if (!active.current) return;
        clearSent(!done);
        // 전송이 끝나면 회의를 종료한다. 이미 접수된 의뢰서는 되돌릴 수 없으므로 종료만 실패해도 전송 결과는 그대로 둔다.
        if (!done && !(await endMeeting()) && active.current) {
          setError({ title: "의뢰서는 전송했지만 회의를 종료하지 못했어요", message: "화면 위쪽 오류를 확인한 뒤 '회의 종료 · 결정 저장' 버튼으로 회의를 종료해 주세요." });
        }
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

  const disabled = !!action || busy || savingDraft;
  return <div className="mt-3 space-y-4">
    {dialog}
    {submitted ? <Notice tone="success" title="관할 교육청에 접수된 의뢰서예요">이 회의에서는 다시 전송할 수 없어요.</Notice> : null}
    {!submitted && !prefill && !error ? <p role="status" className="text-sm text-muted">학교와 학생 정보를 불러오는 중이에요…</p> : null}
    {prefill ? <>
      <p className="text-sm text-muted">학교·학생 정보는 서버에서 가져왔어요. 작성하다가 임시 저장하면 이어서 쓸 수 있어요. 임시 저장, PDF 다운로드, 인쇄만으로는 전송되지 않아요.</p>
      <fieldset disabled={disabled} className="min-w-0 border-0 p-0"><ReferralSheet prefill={prefill} value={value} onChange={setValue} /></fieldset>
      <div aria-live="polite" className="text-sm print:hidden">
        {missing.length > 0 && <><p className="font-bold">전송하려면 다음 항목을 작성하거나 선택해 주세요.</p>
          <ul className="list-disc pl-5">{missing.map(label => <li key={label}>{label}</li>)}</ul></>}
      </div>
    </> : null}
    {conflict ? <Notice tone="error" title="다른 곳에서 먼저 저장했어요">같은 의뢰서를 다른 화면이나 다른 관리자가 먼저 임시 저장했어요. 최신 임시 저장본을 불러오면 지금 입력한 내용은 사라져요.
      <button type="button" onClick={() => void loadLatestDraft()} className="ml-2 font-semibold underline">최신 임시 저장본 불러오기</button></Notice> : null}
    {error ? <Notice tone="error" title={error.title}>{error.message}</Notice> : null}
    <div className="flex flex-wrap gap-2">
      {prefill ? <>
        <Button disabled={disabled || !dirty} onClick={() => void saveDraft()}>{savingDraft ? "저장 중…" : "임시 저장"}</Button>
        <Button disabled={disabled} onClick={() => void run("pdf")}>{action === "pdf" ? "PDF 받는 중…" : "PDF 다운로드"}</Button>
        <Button disabled={disabled} onClick={() => window.print()}>인쇄 / PDF로 저장</Button>
        <Button disabled={disabled || missing.length > 0} variant="primary" onClick={() => void run("send")}>{action === "send" ? "전송 중…" : "관할 교육청에 전송"}</Button>
      </> : !submitted && error ? <Button onClick={() => { setError(null); setAttempt(a => a + 1); }}>다시 불러오기</Button> : null}
      <Button disabled={disabled} onClick={close}>{prefill && dirty ? "저장하지 않고 닫기" : "닫기"}</Button>
    </div>
  </div>;
}
