"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import type { DescribedError } from "@/lib/api/errors";
import type { ObservationForm as FormSpec, ObservationIntensity, ObservationPlace } from "@/lib/api/types";
import { ToastOnChange } from "@/components/ui/ToastOnChange";
import { PHOTO_HELP, readObservationPhoto, type PickedPhoto } from "@/lib/record/observationPhoto";
import { ObservationPhoto } from "./ObservationPhoto";

export type Draft = { items: string[]; strengths: string[]; intensity: ObservationIntensity | null; place: ObservationPlace | null; /** 장소가 기타일 때의 상세 장소 */ placeOther: string; memo: string;
  /** 새로 고른 사진 */ photo: PickedPhoto | null;
  /** 수정 중인 기록에 원래 붙어 있던 사진 */ existingPhotoId: string | null; /** 원래 사진을 빼기로 했는지 */ removePhoto: boolean };
export const EMPTY_DRAFT: Draft = { items: [], strengths: [], intensity: null, place: null, placeOther: "", memo: "", photo: null, existingPhotoId: null, removePhoto: false };

/** 서버로 보낼 사진 칸: 새 사진이면 값, 원래 사진을 뺐으면 null, 그대로면 생략(undefined). */
export const photoField = (d: Draft) => (d.photo ? { mime: d.photo.mime, content_base64: d.photo.content_base64 } : d.removePhoto ? null : undefined);
const LIMITS = { items: 40, strengths: 4, memo: 1000, placeOther: 100 };

/** 기타 장소를 골랐는데 상세 장소를 적지 않았으면 저장할 수 없다. */
export const placeIncomplete = (d: Draft) => d.place === "OTHER" && d.placeOther.trim() === "";
/** 서버로 보낼 장소 칸. 기타일 때만 상세 장소를 보낸다. */
export const placeFields = (d: Draft) => ({ place: d.place, place_other: d.place === "OTHER" ? d.placeOther.trim() : null });

const pill = (on: boolean, fill?: boolean) =>
  `h-9 rounded-full border px-4 text-[13px] font-semibold transition-colors ${fill ? "flex-1" : ""} ${on ? "border-app-blue bg-app-blue text-white" : "border-app-line bg-surface text-app-ink-2"}`;

/** 3단계 기록 폼: 영역 탭 → 어려움 항목 → 강도·장소·메모·사진 → 강점(맨 아래) → 하단 저장 바. 어려움이나 강점 중 하나만 있어도 저장한다. */
export function ObservationForm({ spec, draft, onChange, onSave, busy, error, saveLabel = "기록 저장", onCancel, recordId }: { spec: FormSpec; draft: Draft; onChange: (d: Draft) => void; onSave: () => void; busy: boolean; error: DescribedError | null; saveLabel?: string; /** 있으면 저장 바에 취소 버튼을 둔다(수정 화면). */ onCancel?: () => void; /** 수정 중인 기록 id(원래 사진을 불러오는 데 쓴다) */ recordId?: string }) {
  const [photoError, setPhotoError] = useState<string | null>(null);
  const pickPhoto = async (file: File | undefined) => {
    if (!file) return;
    setPhotoError(null);
    const r = await readObservationPhoto(file);
    if (!r.ok) return setPhotoError(r.message);
    if (draft.photo) URL.revokeObjectURL(draft.photo.preview);
    onChange({ ...draft, photo: r.photo, removePhoto: false });
  };
  const dropPhoto = () => {
    if (draft.photo) URL.revokeObjectURL(draft.photo.preview);
    onChange({ ...draft, photo: null, removePhoto: draft.existingPhotoId !== null });
  };
  const [domain, setDomain] = useState<string | null>(null);
  const [showExamples, setShowExamples] = useState(false);
  const active = spec.domains.find((d) => d.code === (domain ?? spec.domains[0]?.code));
  const total = draft.items.length + draft.strengths.length;
  const toggle = (key: "items" | "strengths", code: string) => {
    const list = draft[key];
    onChange({ ...draft, [key]: list.includes(code) ? list.filter((c) => c !== code) : [...list, code] });
  };

  // Ctrl/⌘+Enter로 저장한다. 마우스로 저장 바까지 내려가지 않아도 돼서 연속 기록이 빨라진다.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !e.repeat && total > 0 && !busy && !placeIncomplete(draft)) {
        e.preventDefault();
        onSave();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [total, busy, onSave, draft]);

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex-1 space-y-4 px-3 pb-24 pt-3">
        <div role="tablist" aria-label="영역" className="grid grid-cols-5 gap-1">
          {spec.domains.map((d) => {
            const on = d.code === active?.code;
            const has = d.items.some((i) => draft.items.includes(i.code));
            return (
              <button key={d.code} role="tab" aria-selected={on} type="button" onClick={() => { setDomain(d.code); setShowExamples(false); }} className={`relative flex flex-col items-center rounded-xl border py-1.5 ${on ? "border-app-primary bg-app-primary-soft text-app-primary-ink" : "border-app-line bg-surface text-app-ink-2"}`}>
                <span className="text-sm font-bold">{d.code}</span>
                <span className="text-[11px] font-semibold">{d.label}</span>
                {has ? <span aria-label="선택한 항목 있음" className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-app-blue" /> : null}
              </button>
            );
          })}
        </div>

        {active ? (
          <section aria-label={active.title}>
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-[15px] font-bold text-app-ink">{active.title}</h2>
              <button type="button" aria-pressed={showExamples} onClick={() => setShowExamples(!showExamples)} className="shrink-0 text-xs font-semibold text-app-ink-3 underline">관찰 예시 {showExamples ? "닫기" : "보기"}</button>
            </div>
            <ul className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-3">
              {active.items.map((i) => {
                const on = draft.items.includes(i.code);
                const full = !on && draft.items.length >= LIMITS.items;
                return (
                  <li key={i.code}>
                    <button type="button" role="checkbox" aria-checked={on} disabled={full} aria-label={`${i.label}, ${i.code}`} onClick={() => toggle("items", i.code)} className={`flex h-11 w-full items-center gap-1.5 rounded-xl px-[11px] text-left disabled:opacity-45 ${on ? "border-2 border-app-primary bg-app-primary-soft px-[10px]" : "border border-app-line bg-surface"}`}>
                      <span className={`min-w-0 flex-1 truncate text-sm ${on ? "font-bold text-app-primary-ink" : "font-semibold text-app-ink"}`}>{i.label}</span>
                      <span className={`text-[10.5px] ${on ? "text-app-primary-ink" : "text-app-ink-3"}`}>{i.code}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {showExamples ? (
              <ul className="mt-2 space-y-1 rounded-xl bg-dark px-3 py-2.5 text-xs leading-5 text-white">
                {active.items.map((i) => <li key={i.code}><b>{i.label}</b> · {i.example}</li>)}
              </ul>
            ) : null}
          </section>
        ) : null}

        <section aria-label="강도">
          <h2 className="text-[13px] font-bold text-app-ink-2">얼마나 두드러졌나요? <span className="font-normal text-app-ink-3">(선택)</span></h2>
          <div role="radiogroup" className="mt-2 flex gap-2">
            {spec.intensities.map((o) => (
              <button key={o.code} type="button" role="radio" aria-checked={draft.intensity === o.code} onClick={() => onChange({ ...draft, intensity: draft.intensity === o.code ? null : (o.code as ObservationIntensity) })} className={pill(draft.intensity === o.code, true)}>{o.label}</button>
            ))}
          </div>
        </section>

        <section aria-label="장소">
          <h2 className="text-[13px] font-bold text-app-ink-2">어디에서 봤나요? <span className="font-normal text-app-ink-3">(선택)</span></h2>
          <div role="radiogroup" className="mt-2 flex flex-wrap gap-2">
            {spec.places.map((o) => (
              <button key={o.code} type="button" role="radio" aria-checked={draft.place === o.code} onClick={() => onChange({ ...draft, place: draft.place === o.code ? null : (o.code as ObservationPlace), placeOther: "" })} className={pill(draft.place === o.code)}>{o.label}</button>
            ))}
          </div>
          {draft.place === "OTHER" ? (
            <label className="mt-2 block text-[13px] font-bold text-app-ink-2">
              어디인지 적어 주세요
              <input value={draft.placeOther} maxLength={LIMITS.placeOther} onChange={(e) => onChange({ ...draft, placeOther: e.target.value })} placeholder="예: 별관 입구" aria-invalid={placeIncomplete(draft)} className="mt-1.5 h-11 w-full rounded-xl border border-app-line bg-surface px-3 text-sm font-normal text-app-ink outline-none focus-visible:outline-2 focus-visible:outline-app-primary" />
              {placeIncomplete(draft) ? <span className="mt-1 block text-xs font-normal text-app-ink-3">기타를 골랐다면 장소를 1자 이상 적어야 저장돼요.</span> : null}
            </label>
          ) : null}
        </section>

        <label className="block text-[13px] font-bold text-app-ink-2">
          메모 <span className="font-normal text-app-ink-3">(선택)</span>
          <input value={draft.memo} maxLength={LIMITS.memo} onChange={(e) => onChange({ ...draft, memo: e.target.value })} placeholder="한 줄로 적어도 돼요" className="mt-2 h-11 w-full rounded-xl border border-app-line bg-surface px-3 text-sm font-normal text-app-ink outline-none focus-visible:outline-2 focus-visible:outline-app-primary" />
        </label>

        <section aria-label="사진" className="space-y-2">
          <h2 className="text-[13px] font-bold text-app-ink-2">사진 <span className="font-normal text-app-ink-3">(선택, 한 장)</span></h2>
          {draft.photo ? (
            <div className="flex items-start gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={draft.photo.preview} alt="붙일 사진 미리보기" className="max-h-40 rounded-lg border border-app-line object-contain" />
              <button type="button" onClick={dropPhoto} className="text-xs font-semibold text-app-ink-3 underline">사진 빼기</button>
            </div>
          ) : draft.existingPhotoId && !draft.removePhoto && recordId ? (
            <div className="flex items-start gap-3">
              <ObservationPhoto recordId={recordId} photoId={draft.existingPhotoId} />
              <button type="button" onClick={dropPhoto} className="text-xs font-semibold text-app-ink-3 underline">사진 빼기</button>
            </div>
          ) : null}
          <label className="inline-flex h-9 cursor-pointer items-center rounded-full border border-app-line bg-surface px-4 text-[13px] font-semibold text-app-ink-2">
            {draft.photo || (draft.existingPhotoId && !draft.removePhoto) ? "다른 사진으로 바꾸기" : "사진 고르기"}
            <input type="file" accept="image/jpeg,image/png" className="sr-only" onChange={(e) => { void pickPhoto(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          <p className="text-xs text-app-ink-3">{PHOTO_HELP} 사진 없이도 저장할 수 있어요.</p>
          {photoError ? <p role="alert" className="text-xs text-danger">{photoError}</p> : null}
        </section>

        <section aria-label="강점" className="rounded-2xl border border-app-lime-line/40 bg-app-lime-soft p-3">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-app-lime-ink">
            <Star aria-hidden className="size-4 fill-current" />강점도 함께 <span className="text-app-ink-3 font-normal">S</span>
          </h2>
          <ul className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-4">
            {spec.strengths.map((s) => {
              const on = draft.strengths.includes(s.code);
              const full = !on && draft.strengths.length >= LIMITS.strengths;
              return (
                <li key={s.code}>
                  <button type="button" role="checkbox" aria-checked={on} disabled={full} title={s.example} aria-label={`강점 ${s.label}, ${s.code}`} onClick={() => toggle("strengths", s.code)} className={`flex h-10 w-full items-center rounded-lg px-[11px] text-left disabled:opacity-45 ${on ? "border-2 border-app-lime-line bg-app-lime px-[10px] font-bold text-app-lime-ink" : "border border-app-line bg-surface font-medium text-app-ink"}`}>
                    <span className="truncate text-[13.5px]">{s.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <ToastOnChange tone="error" value={error} />
        {total > 0 || draft.memo ? (
          <button type="button" onClick={() => onChange(EMPTY_DRAFT)} className="text-xs font-semibold text-app-ink-3 underline">작성 중인 내용 지우기</button>
        ) : null}
      </div>

      <div className="sticky bottom-0 flex items-center gap-3 border-t border-app-line bg-surface px-3 py-2.5">
        <p className="min-w-0 flex-1 text-xs leading-4 text-app-ink-2">
          {total > 0 ? <><b>어려움 {draft.items.length}개 · 강점 {draft.strengths.length}개</b> 선택됨<br /></> : <>항목이나 강점을 골라 주세요<br /></>}
          <span className="text-app-ink-3">기록은 지원팀만 봐요<span className="hidden lg:inline"> · Ctrl(⌘)+Enter로 저장</span></span>
        </p>
        {onCancel ? <button type="button" disabled={busy} onClick={onCancel} className="h-11 shrink-0 rounded-xl border border-app-line bg-surface px-4 text-sm font-semibold text-app-ink-2 disabled:opacity-50">취소</button> : null}
        <button type="button" aria-keyshortcuts="Control+Enter Meta+Enter" disabled={total === 0 || busy || placeIncomplete(draft)} onClick={onSave} className="h-11 shrink-0 rounded-xl bg-app-primary px-5 text-sm font-bold text-white disabled:bg-app-line disabled:text-app-ink-3">
          {busy ? "저장하는 중…" : saveLabel}
        </button>
      </div>
    </div>
  );
}
