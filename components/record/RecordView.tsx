"use client";

import { useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { useObservationForm } from "@/hooks/useObservationForm";
import { useStudents } from "@/hooks/useStudents";
import { StudentPhoto } from "@/components/students/StudentPhoto";
import { createCrisisAlert, createObservation } from "@/lib/api/endpoints";
import { describeError, type DescribedError } from "@/lib/api/errors";
import type { CrisisCode, CrisisCreated, ObservationIntensity, ObservationPlace, ObservationResult } from "@/lib/api/types";
import { CRISIS_TYPES } from "@/lib/support/crisis";

type Step = "student" | "form" | "saved" | "crisis" | "crisisSent";
type Who = { grade: string; classNo: string; studentNo: string; name: string };

const num = (v: string) => (/^\d+$/.test(v) ? Number(v) : NaN);
const chip = (on: boolean) =>
  `rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-colors ${on ? "border-brand bg-brand text-white" : "border-line bg-surface text-ink-2"}`;

/** 모바일 앱의 10초 기록 흐름(학생 → 영역·항목 → 강점·강도·장소·메모 → 저장)을 웹 폭 430px로 옮긴 화면. */
export function RecordView() {
  const { form, error: formError, reload } = useObservationForm();
  const students = useStudents();
  const [step, setStep] = useState<Step>("student");
  const [who, setWho] = useState<Who>({ grade: "", classNo: "", studentNo: "", name: "" });
  const [studentId, setStudentId] = useState<string | null>(null);

  const [domain, setDomain] = useState<string | null>(null);
  const [items, setItems] = useState<string[]>([]);
  const [strengths, setStrengths] = useState<string[]>([]);
  const [intensity, setIntensity] = useState<ObservationIntensity | null>(null);
  const [place, setPlace] = useState<ObservationPlace | null>(null);
  const [memo, setMemo] = useState("");

  const [crisisCode, setCrisisCode] = useState<CrisisCode | null>(null);
  const [crisisText, setCrisisText] = useState("");

  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<DescribedError | null>(null);
  const [saved, setSaved] = useState<ObservationResult | null>(null);
  const [crisisResult, setCrisisResult] = useState<CrisisCreated | null>(null);
  // 같은 제출을 다시 보낼 때 같은 키를 쓰면 서버가 중복 기록을 만들지 않는다.
  const keyRef = useRef<{ key: string; body: string } | null>(null);
  const crisisIdRef = useRef<{ id: string; body: string } | null>(null);

  const activeDomain = form?.domains.find((d) => d.code === (domain ?? form.domains[0]?.code));
  const whoOk = studentId !== null || [num(who.grade) >= 1 && num(who.grade) <= 6, num(who.classNo) >= 1, num(who.studentNo) >= 1, who.name.trim().length > 0].every(Boolean);
  const recordOk = items.length + strengths.length > 0;
  const noRecipients = crisisResult?.routing_warning === "NO_RECIPIENTS" || crisisResult?.recipient_count === 0;
  const picks = useMemo(() => (students.status === "ready" ? students.students : []), [students]);
  const picked = picks.find((p) => p.id === studentId) ?? null;

  const toggle = (list: string[], set: (v: string[]) => void, code: string) =>
    set(list.includes(code) ? list.filter((c) => c !== code) : [...list, code]);

  const pickStudent = (id: string) => {
    const s = picks.find((p) => p.id === id);
    setStudentId(s?.id ?? null);
    if (!s) return setWho({ grade: "", classNo: "", studentNo: "", name: "" });
    setWho({ grade: String(s.grade ?? ""), classNo: String(s.class_no ?? ""), studentNo: String(s.student_no ?? ""), name: s.display_name });
  };

  const reset = () => {
    setItems([]);
    setStrengths([]);
    setIntensity(null);
    setPlace(null);
    setMemo("");
    setCrisisCode(null);
    setCrisisText("");
    setErr(null);
    keyRef.current = null;
    crisisIdRef.current = null;
  };

  const submit = async () => {
    if (!whoOk || !recordOk || busy) return;
    setBusy(true);
    setErr(null);
    const body = {
      // 목록에서 고른 학생은 id로, 직접 입력한 학생은 학년·반·번호·이름으로 보낸다.
      ...(studentId
        ? { student_id: studentId }
        : { student: { grade: num(who.grade), class_no: num(who.classNo), student_no: num(who.studentNo), name: who.name.trim() } }),
      item_codes: items,
      strength_codes: strengths,
      intensity,
      place,
      memo: memo.trim(),
    };
    // 같은 내용을 다시 보낼 때만 같은 키를 쓴다. 내용을 고쳤다면 다른 기록이라 새 키를 쓴다.
    const fingerprint = JSON.stringify(body);
    if (keyRef.current?.body !== fingerprint) keyRef.current = { key: crypto.randomUUID(), body: fingerprint };
    try {
      const result = await createObservation(body, keyRef.current.key);
      setSaved(result);
      setStep("saved");
    } catch (e) {
      setErr(describeError(e));
    } finally {
      setBusy(false);
    }
  };

  const sendCrisis = async () => {
    if (!studentId || !crisisCode || !crisisText.trim() || busy) return;
    setBusy(true);
    setErr(null);
    const fingerprint = JSON.stringify([studentId, crisisCode, crisisText.trim()]);
    if (crisisIdRef.current?.body !== fingerprint) crisisIdRef.current = { id: crypto.randomUUID(), body: fingerprint };
    try {
      const result = await createCrisisAlert({ request_id: crisisIdRef.current.id, student_id: studentId, crisis_code: crisisCode, content: crisisText.trim() });
      setCrisisResult(result);
      setStep("crisisSent");
    } catch (e) {
      setErr(describeError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[430px] flex-col bg-surface shadow-[0_0_0_1px_var(--color-line)]">
      <header className="flex items-center gap-2 border-b border-line-soft px-4 py-3">
        {step === "form" || step === "crisis" ? (
          <button type="button" aria-label="이전으로" disabled={busy} onClick={() => { setErr(null); setStep(step === "crisis" ? "form" : "student"); }} className="-ml-1 rounded-md p-1 text-ink-2">
            <ChevronLeft aria-hidden className="size-5" />
          </button>
        ) : null}
        <span className="text-sm font-bold text-ink">관찰 기록하기</span>
      </header>

      <div className="flex flex-1 flex-col gap-5 px-4 pb-24 pt-5">
        {step === "student" ? (
          <>
            <div>
              <h1 className="text-xl font-bold text-ink">누구를 관찰했나요?</h1>
              <p className="mt-1 text-[13px] text-muted">담당 학생에서 고르면 돼요. 목록에 없으면 직접 입력할 수 있어요. 기록은 10초면 끝나요.</p>
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-ink-2">
                담당 학생에서 고르기
                <select value={studentId ?? ""} disabled={picks.length === 0} onChange={(e) => pickStudent(e.target.value)} className="mt-1.5 h-11 w-full rounded-[10px] border border-line bg-surface px-3 text-sm text-ink disabled:bg-canvas disabled:text-muted">
                  <option value="">{picks.length > 0 ? "목록에 없어요 · 직접 입력" : "직접 입력"}</option>
                  {picks.map((p) => <option key={p.id} value={p.id}>{p.display_name}{p.grade ? ` · ${p.grade}학년 ${p.class_no}반 ${p.student_no}번` : ` · ${p.reference}`}</option>)}
                </select>
              </label>
              {picked ? (
                <div className="mt-3 flex items-center gap-3 rounded-[10px] bg-canvas px-3 py-2.5">
                  <StudentPhoto studentId={picked.id} photoId={picked.photo_id} name={picked.display_name} size="md" />
                  <p className="text-sm font-semibold text-ink">{picked.display_name}</p>
                </div>
              ) : null}
              {students.status === "loading" ? <p role="status" className="mt-1.5 text-xs text-muted">담당 학생을 불러오는 중이에요…</p> : null}
              {students.status === "ready" && picks.length === 0 ? <p role="status" className="mt-1.5 text-xs text-muted">담당 학생이 없어요. 직접 입력해 주세요.</p> : null}
              {students.status === "unauthenticated" ? <p role="status" className="mt-1.5 text-xs text-muted">로그인이 필요해요. 다시 로그인한 뒤 목록을 불러와 주세요.</p> : null}
              {students.status === "error" && students.error ? (
                <div className="mt-2 space-y-2">
                  <Notice tone="error" title={students.error.title}>{students.error.message} 직접 입력해도 기록할 수 있어요.</Notice>
                  <Button size="sm" onClick={students.reload}>다시 불러오기</Button>
                </div>
              ) : null}
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {([["grade", "학년"], ["classNo", "반"], ["studentNo", "번호"]] as const).map(([k, label]) => (
                <label key={k} className="block text-[13px] font-semibold text-ink-2">
                  {label}
                  <input inputMode="numeric" readOnly={studentId !== null} value={who[k]} onChange={(e) => setWho({ ...who, [k]: e.target.value.replace(/\D/g, "").slice(0, 3) })} className="mt-1.5 h-11 w-full rounded-[10px] border border-line px-3 text-center text-base text-ink focus-visible:outline-2 focus-visible:outline-brand" />
                </label>
              ))}
            </div>
            <label className="block text-[13px] font-semibold text-ink-2">
              이름
              <input value={who.name} maxLength={100} readOnly={studentId !== null} onChange={(e) => setWho({ ...who, name: e.target.value })} className="mt-1.5 h-11 w-full rounded-[10px] border border-line px-3 text-base text-ink focus-visible:outline-2 focus-visible:outline-brand" />
            </label>
            <Notice>관찰 기록은 평가·징계·성적에 쓰이지 않고, 입력 건수는 업무평가에 쓰이지 않아요.</Notice>
            <Button variant="primary" disabled={!whoOk || !form} onClick={() => { reset(); setStep("form"); }}>
              {form ? "다음" : "양식을 불러오는 중…"}
            </Button>
            {formError ? (
              <div className="space-y-2">
                <Notice tone="error" title={formError.title}>{formError.message}</Notice>
                <Button onClick={reload}>다시 불러오기</Button>
              </div>
            ) : null}
          </>
        ) : null}

        {step === "form" && form ? (
          <>
            <div className="flex items-center gap-3">
              {picked ? <StudentPhoto studentId={picked.id} photoId={picked.photo_id} name={picked.display_name} size="md" /> : null}
              <div>
              <h1 className="text-xl font-bold text-ink">{who.name}</h1>
              {who.grade && who.classNo && who.studentNo ? <p className="text-[13px] text-muted">{who.grade}학년 {who.classNo}반 {who.studentNo}번</p> : null}
              </div>
            </div>

            <section aria-label="영역">
              <div role="tablist" className="flex gap-1.5 overflow-x-auto pb-1">
                {form.domains.map((d) => {
                  const on = d.code === activeDomain?.code;
                  const count = d.items.filter((i) => items.includes(i.code)).length;
                  return (
                    <button key={d.code} role="tab" aria-selected={on} type="button" onClick={() => setDomain(d.code)} className={`${chip(on)} shrink-0`}>
                      {d.label}{count ? ` ${count}` : ""}
                    </button>
                  );
                })}
              </div>
              {activeDomain ? (
                <div className="mt-3">
                  <h2 className="text-sm font-semibold text-ink">{activeDomain.title}</h2>
                  <ul className="mt-2 space-y-2">
                    {activeDomain.items.map((i) => {
                      const on = items.includes(i.code);
                      return (
                        <li key={i.code}>
                          <button type="button" aria-pressed={on} onClick={() => toggle(items, setItems, i.code)} className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left ${on ? "border-brand bg-brand-row" : "border-line bg-surface"}`}>
                            <span aria-hidden className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border ${on ? "border-brand bg-brand text-white" : "border-switch-off"}`}>{on ? <Check className="size-3.5" /> : null}</span>
                            <span>
                              <span className="block text-sm font-semibold text-ink">{i.label}</span>
                              <span className="block text-xs text-muted">{i.example}</span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : null}
            </section>

            <section aria-label="강점">
              <h2 className="text-sm font-semibold text-ink">잘하는 점도 남겨요</h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {form.strengths.map((s) => (
                  <button key={s.code} type="button" aria-pressed={strengths.includes(s.code)} title={s.example} onClick={() => toggle(strengths, setStrengths, s.code)} className={chip(strengths.includes(s.code))}>{s.label}</button>
                ))}
              </div>
            </section>

            <section aria-label="강도">
              <h2 className="text-sm font-semibold text-ink">얼마나 두드러졌나요? <span className="font-normal text-muted">(선택)</span></h2>
              <div className="mt-2 flex gap-2">
                {form.intensities.map((o) => (
                  <button key={o.code} type="button" aria-pressed={intensity === o.code} onClick={() => setIntensity(intensity === o.code ? null : (o.code as ObservationIntensity))} className={`${chip(intensity === o.code)} flex-1`}>{o.label}</button>
                ))}
              </div>
            </section>

            <section aria-label="장소">
              <h2 className="text-sm font-semibold text-ink">어디에서 봤나요? <span className="font-normal text-muted">(선택)</span></h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {form.places.map((o) => (
                  <button key={o.code} type="button" aria-pressed={place === o.code} onClick={() => setPlace(place === o.code ? null : (o.code as ObservationPlace))} className={chip(place === o.code)}>{o.label}</button>
                ))}
              </div>
            </section>

            <label className="block text-sm font-semibold text-ink">
              메모 <span className="font-normal text-muted">(선택 · {memo.length}/1000)</span>
              <textarea value={memo} maxLength={1000} rows={3} onChange={(e) => setMemo(e.target.value)} className="mt-2 w-full rounded-xl border border-line px-3 py-2.5 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand" />
            </label>

            {studentId ? (
              <button type="button" onClick={() => { setErr(null); setStep("crisis"); }} className="flex items-center gap-2 rounded-xl border border-danger/30 bg-danger-row px-3.5 py-3 text-left text-[13px] font-semibold text-danger">
                <AlertTriangle aria-hidden className="size-4 shrink-0" />
                위기 신호를 봤어요 · 담당 교직원에게 바로 알려요
              </button>
            ) : (
              <p className="text-xs text-muted">위기 신호 알림은 담당 학생 목록에서 고른 학생에게만 보낼 수 있어요.</p>
            )}

            {err ? <Notice tone="error" title={err.title}>{err.message}</Notice> : null}
            {items.length + strengths.length > 0 || memo ? (
              <button type="button" onClick={() => { reset(); }} className="text-xs font-semibold text-muted underline">작성 중인 내용 지우기</button>
            ) : null}
          </>
        ) : null}

        {step === "saved" && saved ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-brand-soft text-brand"><Check aria-hidden className="size-7" /></span>
            <h1 className="text-xl font-bold text-ink">기록했어요</h1>
            <p className="text-[13px] text-muted">{who.name} 학생 · 항목 {saved.item_codes.length}개 · 강점 {saved.strength_codes.length}개</p>
            <div className="mt-4 flex w-full flex-col gap-2">
              <Button variant="primary" onClick={() => { reset(); setStep("form"); }}>같은 학생 한 번 더 기록</Button>
              <Button onClick={() => { reset(); setWho({ grade: who.grade, classNo: who.classNo, studentNo: "", name: "" }); setStudentId(null); setStep("student"); }}>다른 학생 기록</Button>
            </div>
          </div>
        ) : null}

        {step === "crisis" ? (
          <>
            <div>
              <h1 className="text-xl font-bold text-danger">위기 신호 알리기</h1>
              <p className="text-[13px] text-muted">{who.name} 학생 · 지정된 담당 교직원에게 즉시 전해져요.</p>
            </div>
            <ul className="space-y-2">
              {CRISIS_TYPES.map((c) => (
                <li key={c.code}>
                  <button type="button" aria-pressed={crisisCode === c.code} onClick={() => setCrisisCode(c.code)} className={`w-full rounded-xl border px-3.5 py-3 text-left ${crisisCode === c.code ? "border-danger bg-danger-row" : "border-line"}`}>
                    <span className="block text-sm font-semibold text-ink">{c.code} {c.label}</span>
                    <span className="block text-xs text-muted">{c.hint}</span>
                  </button>
                </li>
              ))}
            </ul>
            <label className="block text-sm font-semibold text-ink">
              본 것·들은 것 <span className="font-normal text-muted">({crisisText.length}/2000)</span>
              <textarea value={crisisText} maxLength={2000} rows={4} onChange={(e) => setCrisisText(e.target.value)} className="mt-2 w-full rounded-xl border border-line px-3 py-2.5 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand" />
            </label>
            {err ? <Notice tone="error" title={err.title}>{err.message}</Notice> : null}
            <Button variant="dark" disabled={!crisisCode || !crisisText.trim() || busy} onClick={sendCrisis}>{busy ? "보내는 중…" : "담당 교직원에게 알리기"}</Button>
          </>
        ) : null}

        {step === "crisisSent" ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-danger-soft text-danger"><Check aria-hidden className="size-7" /></span>
            {noRecipients ? (
              <>
                <h1 className="text-xl font-bold text-ink">신고를 접수했어요</h1>
                <Notice tone="error" title="알림을 받을 담당자가 없어요">이 위기 유형에 지정된 담당 직무가 없어서 아무에게도 알림이 가지 않았어요. 학교 관리자나 담당 교직원에게 직접 알려 주세요.</Notice>
              </>
            ) : (
              <>
                <h1 className="text-xl font-bold text-ink">신고를 접수했어요</h1>
                <p className="text-[13px] leading-5 text-muted">
                  알림 대상은 {crisisResult?.recipient_count ?? 0}명이에요. 담당자가 확인했는지는 이 화면에서 알 수 없어요. 학생 곁에서 안전을 먼저 확인해 주세요.
                </p>
              </>
            )}
            <Button className="mt-4 w-full" onClick={() => { setCrisisCode(null); setCrisisText(""); setCrisisResult(null); setErr(null); crisisIdRef.current = null; setStep("form"); }}>기록으로 돌아가기</Button>
          </div>
        ) : null}
      </div>

      {step === "form" ? (
        <div className="sticky bottom-0 border-t border-line-soft bg-surface px-4 py-3">
          <Button variant="primary" className="w-full" disabled={!recordOk || busy} onClick={submit}>
            {busy ? "저장하는 중…" : recordOk ? `기록 저장 (${items.length + strengths.length})` : "항목이나 강점을 골라 주세요"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
