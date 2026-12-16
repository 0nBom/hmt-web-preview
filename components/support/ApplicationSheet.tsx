"use client";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { ApplicationFields, MeetingApplication } from "@/lib/api/types";
import { options } from "./ReferralSheet";

type Props = {
  form: MeetingApplication;
  value: ApplicationFields;
  onChange: (value: ApplicationFields) => void;
  readOnly: boolean;
  busy: boolean;
  dirty: boolean;
  download: () => Promise<void>;
};
type Group = keyof typeof options & keyof ApplicationFields;
type TextField = Exclude<keyof ApplicationFields, Group>;
const control = "mt-1 block w-full min-w-0 rounded-lg border border-line bg-surface px-3 py-2 text-sm font-normal text-ink disabled:bg-canvas disabled:text-ink focus-visible:outline-2 focus-visible:outline-brand";

export function ApplicationSheet({ form, value, onChange, readOnly, busy, dirty, download }: Props) {
  const change = (key: TextField, text: string) =>
    onChange({ ...value, [key]: key === "application_date" && !text ? null : text });
  const input = (key: TextField, label: string, type = "text") => (
    <label className="block min-w-0 text-sm font-medium text-ink-2">
      {label}
      <input type={type} autoComplete="off" className={control} maxLength={160}
        value={value[key] ?? ""} onChange={e => change(key, e.target.value)} />
    </label>
  );
  const group = (key: Group, label: string, other?: TextField) => (
    <fieldset className="border-0 border-b border-line py-3 last:border-b-0">
      <legend className="pt-2 text-sm font-semibold text-ink">{label}</legend>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {options[key].map(option => {
          const selected = value[key].includes(option);
          return (
            <label key={option} className="flex items-center gap-2 text-sm text-ink">
              <input type="checkbox" className="size-4 shrink-0 accent-brand" checked={selected}
                onChange={() => onChange({ ...value,
                  [key]: selected ? value[key].filter(v => v !== option) : [...value[key], option],
                  ...(other && selected && option === "기타" ? { [other]: "" } : {}),
                })} />
              {option}
            </label>
          );
        })}
      </div>
      {other && value[key].includes("기타") && <div className="mt-2">{input(other, label + " 기타 내용")}</div>}
    </fieldset>
  );
  return (
    <Card className="min-w-0 p-[22px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-bold text-ink">학생맞춤통합지원 신청서</h2>
          <p className="mt-1 text-sm text-muted">교내 협의체용 · 교육청으로 전송되지 않아요.</p>
        </div>
        <Button disabled={busy} onClick={() => void download()}>
          {dirty ? "임시 저장 후 신청서 PDF 받기" : "신청서 PDF 받기"}
        </Button>
      </div>
      <fieldset className="mt-4 min-w-0 space-y-4 border-0 p-0" disabled={busy || readOnly}>
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-brand-soft px-4 py-3 text-sm text-brand-dark">
          <span>대상 학생</span><strong>{form.student_name}</strong><span>{form.grade}학년 {form.class_no}반</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {input("applicant_name","신청자명")}{input("position","직위")}
          {input("relationship","학생과의 관계")}{input("application_date","신청일","date")}
        </div>
        <details className="rounded-xl border border-line px-4 py-3">
          <summary className="cursor-pointer text-sm font-semibold text-ink">학생 기본사항 · 연락처 · 어려움 (선택)</summary>
          <p className="mt-3 text-sm text-muted">확인한 정보만 입력하세요. 해당하는 항목을 여러 개 선택할 수 있어요.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {input("birth_date","생년월일","date")}
            <label className="text-sm font-medium text-ink-2">성별
              <select className={control} value={value.gender} onChange={e => change("gender",e.target.value)}>
                <option value="">미입력</option><option>남</option><option>여</option>
              </select>
            </label>
            {input("student_phone","학생 연락처","tel")}{input("guardian_phone","보호자 연락처","tel")}
            <div className="sm:col-span-2 xl:col-span-4">{input("address","주소")}</div>
          </div>
          {group("benefits","기초수급 보장현황")}{group("family","가족현황","family_other")}
          {group("student_status","학생현황","student_other")}{group("academic","학업","academic_other")}
          {group("emotional","심리·정서","emotional_other")}{group("care","돌봄·안전·건강","care_other")}
          {group("economic","경제·생활","economic_other")}{input("difficulty_other","기타 어려움")}
        </details>
        <div className="grid gap-4 md:grid-cols-2">
          {(["reason", "support_request"] as const).map(key => (
            <label key={key} className="text-sm font-semibold text-ink">
              {key === "reason" ? "신청 사유" : "지원 요청 사항"}
              <textarea rows={4} maxLength={2000} className={control} value={value[key]}
                onChange={e => change(key,e.target.value)} />
            </label>
          ))}
        </div>
        {!readOnly && <p className="text-sm text-muted">회의를 종료하면 신청서와 결정 기록을 함께 저장합니다. 서명은 출력 후 직접 해 주세요.</p>}
      </fieldset>
    </Card>
  );
}
