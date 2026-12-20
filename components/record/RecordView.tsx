"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { useGradeColors } from "@/hooks/useGradeColors";
import { useObservationForm } from "@/hooks/useObservationForm";
import { useStudents } from "@/hooks/useStudents";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { createCrisisAlert, createObservation } from "@/lib/api/endpoints";
import { describeError, type DescribedError } from "@/lib/api/errors";
import type { CrisisCode, CrisisCreated, ObservationResult, StudentSummary } from "@/lib/api/types";
import { CRISIS_TYPES } from "@/lib/support/crisis";
import { CrisisStep } from "./CrisisStep";
import { CrisisSent, SavedStep } from "./DoneSteps";
import { FindStudent } from "./FindStudent";
import { EMPTY_DRAFT, ObservationForm, photoField, placeFields, placeIncomplete, type Draft } from "./ObservationForm";
import { useQueryClient } from "@tanstack/react-query";
import { invalidateAfterCrisisAlert, invalidateAfterObservation } from "@/lib/query/invalidate";
import { StudentHeader } from "./StudentHeader";

type Step = "find" | "form" | "saved" | "crisis" | "crisisSent";

/** 모바일 앱(hmt-app-preview)의 관찰 기록 흐름(학생 찾기 → 기록 폼 → 저장, 위기 신호)을 웹 폭 430px로 옮긴 화면. */
export function RecordView() {
  const { data: form, error: formQueryError, refetch: reload } = useObservationForm();
  const formError = formQueryError ? describeError(formQueryError) : null;
  const client = useQueryClient();
  const students = useStudents("observation");
  const grade = useGradeColors();
  const [step, setStep] = useState<Step>("find");
  const [student, setStudent] = useState<StudentSummary | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [crisisCode, setCrisisCode] = useState<CrisisCode | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<DescribedError | null>(null);
  const [saved, setSaved] = useState<ObservationResult | null>(null);
  const [crisisResult, setCrisisResult] = useState<CrisisCreated | null>(null);
  // 같은 제출을 다시 보낼 때 같은 키를 쓰면 서버가 중복 기록을 만들지 않는다.
  const keyRef = useRef<{ key: string; body: string } | null>(null);
  const crisisIdRef = useRef<{ id: string; body: string } | null>(null);

  // 학생 찾기로 돌아갔다가 같은 학생을 다시 고르면 쓰던 초안을 이어서 쓴다. 기록은 민감해서 화면 메모리에만 두고, 새로고침 때는 이탈 경고로 알린다.
  const drafts = useRef(new Map<string, Draft>());
  const dirty = step !== "saved" && step !== "crisisSent" && (draft.items.length + draft.strengths.length > 0 || draft.memo.trim() !== "");
  useUnsavedGuard(dirty);

  const resetDraft = () => { setDraft(EMPTY_DRAFT); setErr(null); keyRef.current = null; };
  const changeDraft = (d: Draft) => {
    setDraft(d);
    if (!student) return;
    if (d.items.length + d.strengths.length > 0 || d.memo) drafts.current.set(student.id, d);
    else drafts.current.delete(student.id);
  };
  const pick = (s: StudentSummary) => { resetDraft(); setDraft(drafts.current.get(s.id) ?? EMPTY_DRAFT); setStudent(s); setStep("form"); };

  const submit = async () => {
    if (!student || busy || draft.items.length + draft.strengths.length === 0 || placeIncomplete(draft)) return;
    setBusy(true);
    setErr(null);
    const body = { student_id: student.id, item_codes: draft.items, strength_codes: draft.strengths, intensity: draft.intensity, ...placeFields(draft), photo: photoField(draft) ?? undefined, memo: draft.memo.trim() };
    // 같은 내용을 다시 보낼 때만 같은 키를 쓴다. 내용을 고쳤다면 다른 기록이라 새 키를 쓴다.
    const fingerprint = JSON.stringify(body);
    if (keyRef.current?.body !== fingerprint) keyRef.current = { key: crypto.randomUUID(), body: fingerprint };
    try {
      setSaved(await createObservation(body, keyRef.current.key));
      void invalidateAfterObservation(client);
      drafts.current.delete(student.id);
      setStep("saved");
    } catch (e) {
      setErr(describeError(e));
    } finally {
      setBusy(false);
    }
  };

  const sendCrisis = async () => {
    if (!student || !crisisCode || busy) return;
    setBusy(true);
    setErr(null);
    const type = CRISIS_TYPES.find((c) => c.code === crisisCode);
    // 앱처럼 내용 입력칸 없이 유형만 고른다. 서버가 요구하는 content에는 코드와 이름을 보낸다.
    const content = `${crisisCode} ${type?.label ?? ""}`.trim();
    const fingerprint = JSON.stringify([student.id, crisisCode]);
    if (crisisIdRef.current?.body !== fingerprint) crisisIdRef.current = { id: crypto.randomUUID(), body: fingerprint };
    try {
      setCrisisResult(await createCrisisAlert({ request_id: crisisIdRef.current.id, student_id: student.id, crisis_code: crisisCode, content }));
      void invalidateAfterCrisisAlert(client);
      setStep("crisisSent");
    } catch (e) {
      setErr(describeError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-2rem)] w-full max-w-[430px] flex-col lg:max-w-[760px] bg-app-bg shadow-[0_0_0_1px_var(--color-app-line)]">
      {step === "find" ? (
        <>
          <header className="border-b border-app-line bg-surface px-4 py-3">
            <h1 className="text-base font-bold text-app-ink">관찰 기록하기</h1>
            <p className="text-xs text-app-ink-3">학생을 찾으면 10초면 기록이 끝나요.</p>
          </header>
          <FindStudent data={students} colors={grade.colors} configuredGrades={grade.grades} onPick={pick} />
          {formError ? (
            <div className="space-y-2 px-3 pb-4">
              <Notice tone="error" title={formError.title}>{formError.message}</Notice>
              <Button onClick={() => void reload()}>양식 다시 불러오기</Button>
            </div>
          ) : null}
        </>
      ) : null}

      {step === "form" && student ? (
        <>
          <StudentHeader student={student} colors={grade.colors} disabled={busy} onBack={() => { setErr(null); setStep("find"); }} onCrisis={() => { setErr(null); setStep("crisis"); }} />
          {form ? (
            <ObservationForm spec={form} draft={draft} onChange={changeDraft} onSave={submit} busy={busy} error={err} />
          ) : formError ? (
            <div className="space-y-2 p-3">
              <Notice tone="error" title={formError.title}>{formError.message}</Notice>
              <Button onClick={() => void reload()}>다시 불러오기</Button>
            </div>
          ) : (
            <p role="status" className="py-10 text-center text-[13px] text-app-ink-3">양식을 불러오는 중이에요…</p>
          )}
        </>
      ) : null}

      {step === "saved" && student && saved ? (
        <SavedStep student={student} result={saved} onDone={() => { resetDraft(); setStudent(null); setStep("find"); }} />
      ) : null}

      {step === "crisis" && student ? (
        <CrisisStep student={student} code={crisisCode} onCode={setCrisisCode} busy={busy} error={err} onBack={() => { setErr(null); setStep("form"); }} onSend={sendCrisis} />
      ) : null}

      {step === "crisisSent" && student && crisisResult ? (
        <CrisisSent student={student} result={crisisResult} onDone={() => { setCrisisCode(null); setCrisisResult(null); setErr(null); crisisIdRef.current = null; setStep("form"); }} />
      ) : null}
    </div>
  );
}
