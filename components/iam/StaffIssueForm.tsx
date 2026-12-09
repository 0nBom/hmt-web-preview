"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SuggestLoginId } from "@/components/ui/SuggestLoginId";
import { TextField } from "@/components/ui/TextField";
import { suggestStaffLoginId } from "@/lib/api/endpoints";
import type { AccountIssueRequest, Duty, DutyCode } from "@/lib/api/types";
import { normalizePhone, validateContact } from "@/lib/api/validate";
import type { DescribedError } from "@/lib/school/errors";
import { ToastOnChange } from "@/components/ui/ToastOnChange";

const EMPTY = { login_id: "", name: "", email: "", phone: "" };

/** 담임은 역할과 따로 고른다(담임이면서 학맞통 담당자·운영 담당 교사일 수 있다). */
type IssueRole = "STAFF" | "SUPPORT_COORDINATOR" | "SCHOOL_ADMIN";
/** 학교 역할. 서버는 계정의 담당 직무로 역할을 정한다(담임 → 담임, 상담·학교폭력·아동폭력 직무 → 학맞통 담당자, 운영 담당 교사(HEAD_TEACHER) → 학교 관리자, 그 밖 → 일반). */
const ROLES: { id: IssueRole; label: string; hint: string }[] = [
  { id: "STAFF", label: "일반 교직원", hint: "관찰 기록을 쓸 수 있어요. 학생 기록은 열람할 수 없어요." },
  { id: "SUPPORT_COORDINATOR", label: "학맞통 담당자", hint: "관찰 기록을 쓰고, 학교 전체 학생의 기록을 볼 수 있어요. 모든 위기 알림도 받아요." },
  { id: "SCHOOL_ADMIN", label: "학교 관리자 (운영 담당 교사)", hint: "학교 관리자 권한을 위임받아요. 계정·학년 설정 같은 학교 운영을 맡아요." },
];
const COORDINATOR_DUTIES: DutyCode[] = ["COUNSELOR", "SCHOOL_VIOLENCE", "CHILD_ABUSE"];
const DUTY_FALLBACK: Record<DutyCode, string> = { HOMEROOM: "담임", COUNSELOR: "전문상담교사", OTHER_STAFF: "그 밖의 교직원", SCHOOL_VIOLENCE: "학교폭력 담당", CHILD_ABUSE: "아동폭력 담당", HEAD_TEACHER: "운영 담당 교사" };

/** 교직원 한 명 발급: 아이디·이름·이메일·연락처와 담당 업무를 정하면 명단 없이 계정이 만들어진다. 학교 역할은 담당 업무로 정해진다. */
export function StaffIssueForm({
  duties,
  busy,
  error,
  onIssue,
}: {
  duties: Duty[];
  busy: boolean;
  error: DescribedError | null;
  /** 발급에 성공하면 true */
  onIssue: (input: AccountIssueRequest) => Promise<boolean>;
}) {
  const [form, setForm] = useState(EMPTY);
  const [role, setRole] = useState<IssueRole>("STAFF");
  const [coordDuties, setCoordDuties] = useState<DutyCode[]>([]);
  const [touched, setTouched] = useState(false);
  /** 담임 여부와 맡는 학년·반 */
  const [isHomeroom, setIsHomeroom] = useState(false);
  const [homeroom, setHomeroom] = useState({ grade: "", class_no: "" });

  const errors = validateContact(form);

  const dutyLabel = (code: DutyCode) => duties.find((d) => d.code === code)?.label ?? DUTY_FALLBACK[code];
  /** 고른 역할을 서버가 받는 직무 코드로 바꾼다(역할은 서버가 직무에서 정한다). */
  const roleDuties: DutyCode[] = role === "SUPPORT_COORDINATOR" ? coordDuties : role === "SCHOOL_ADMIN" ? ["HEAD_TEACHER"] : isHomeroom ? [] : ["OTHER_STAFF"];
  const dutyCodes: DutyCode[] = [...(isHomeroom ? (["HOMEROOM"] as DutyCode[]) : []), ...roleDuties];
  const gradeOk = /^[1-6]$/.test(homeroom.grade);
  const classOk = /^\d{1,2}$/.test(homeroom.class_no) && Number(homeroom.class_no) >= 1 && Number(homeroom.class_no) <= 50;
  const invalid = Object.values(errors).some(Boolean) || (isHomeroom && !(gradeOk && classOk)) || (role === "SUPPORT_COORDINATOR" && coordDuties.length === 0);
  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value })),
    error: touched ? errors[key] : undefined,
    disabled: busy,
  });

  return (
    <Card className="p-[18px]">
      <h2 className="text-base font-bold text-ink">한 명 발급</h2>
      <p className="mt-0.5 text-xs text-muted">이름·연락처·이메일을 입력하고 학교 역할을 골라요. 교직원 명단은 필요 없어요.</p>

      {(
        <form
          noValidate
          className="mt-4 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setTouched(true);
            if (invalid || busy) return;
            const ok = await onIssue({
              ...form,
              name: form.name.trim(),
              phone: normalizePhone(form.phone),
              duty_codes: dutyCodes,
              ...(isHomeroom ? { grade: Number(homeroom.grade), class_no: Number(homeroom.class_no) } : {}),
            });
            if (ok) {
              // 같은 교직원을 실수로 두 번 발급하지 않도록, 성공하면 입력을 비운다.
              setForm(EMPTY);
              setRole("STAFF");
              setIsHomeroom(false);
              setCoordDuties([]);
              setHomeroom({ grade: "", class_no: "" });
              setTouched(false);
            }
          }}
        >
          <TextField id="staff-login-id" label="아이디" autoComplete="off" maxLength={64} action={<SuggestLoginId disabled={busy} fetchSuggestion={suggestStaffLoginId} onPick={(id) => setForm((f) => ({ ...f, login_id: id }))} />} {...field("login_id")} />
          <TextField id="staff-name" label="이름" autoComplete="off" maxLength={50} placeholder="교직원 이름" {...field("name")} />
          <TextField id="staff-email" label="이메일" type="email" autoComplete="off" maxLength={120} {...field("email")} />
          <TextField id="staff-phone" label="연락처" type="tel" autoComplete="off" maxLength={13} placeholder="01012345678" inputMode="numeric" {...field("phone")} />

          <fieldset>
            <legend className="mb-1.5 text-[13px] font-semibold text-ink">학교 역할</legend>
            <div className="space-y-2">
              {ROLES.map((r) => (
                <label key={r.id} className={`flex cursor-pointer items-start gap-2.5 rounded-[12px] border px-3.5 py-2.5 ${role === r.id ? "border-brand bg-brand-row" : "border-line"}`}>
                  <input type="radio" name="staff-role" className="mt-1 size-4 accent-brand" checked={role === r.id} disabled={busy} onChange={() => setRole(r.id)} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink">{r.label}</span>
                    <span className="block text-xs text-muted">{r.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {role === "SUPPORT_COORDINATOR" ? (
            <fieldset>
              <legend className="mb-1.5 text-[13px] font-semibold text-ink">담당 직무 <span className="font-normal text-muted">(하나 이상)</span></legend>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                {COORDINATOR_DUTIES.map((code) => (
                  <label key={code} className="flex items-center gap-1.5 text-[13px] text-ink-2">
                    <input type="checkbox" className="size-4 accent-brand" checked={coordDuties.includes(code)} disabled={busy} onChange={() => setCoordDuties((l) => (l.includes(code) ? l.filter((c) => c !== code) : [...l, code]))} />
                    {dutyLabel(code)}
                  </label>
                ))}
              </div>
              {touched && coordDuties.length === 0 ? <p className="mt-1 text-xs text-danger">직무를 하나 이상 골라 주세요.</p> : null}
            </fieldset>
          ) : null}

          <div>
            <label className="flex cursor-pointer items-start gap-2.5 rounded-[12px] border border-line px-3.5 py-2.5">
              <input type="checkbox" className="mt-1 size-4 accent-brand" checked={isHomeroom} disabled={busy} onChange={(e) => setIsHomeroom(e.target.checked)} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink">담임</span>
                <span className="block text-xs text-muted">담임을 맡은 교직원이에요. 담당 학년·반 학생의 기록을 볼 수 있어요. 위 역할과 함께 정할 수 있어요.</span>
              </span>
            </label>
            {isHomeroom ? (
              <div className="mt-3">
                <p className="mb-1.5 text-[13px] font-semibold text-ink">담임 학급</p>
                <div className="grid max-w-[260px] grid-cols-2 gap-2">
                  <TextField id="staff-grade" label="학년 (1~6)" inputMode="numeric" maxLength={1} value={homeroom.grade}
                    onChange={(e) => setHomeroom((h) => ({ ...h, grade: e.target.value }))} disabled={busy}
                    error={touched && !gradeOk ? "1~6" : undefined} />
                  <TextField id="staff-class" label="반 (1~50)" inputMode="numeric" maxLength={2} value={homeroom.class_no}
                    onChange={(e) => setHomeroom((h) => ({ ...h, class_no: e.target.value }))} disabled={busy}
                    error={touched && !classOk ? "1~50" : undefined} />
                </div>
              </div>
            ) : null}
          </div>

          <ToastOnChange tone="error" value={error} />

          <Button type="submit" variant="primary" className="w-full" disabled={busy}>
            {busy ? "발급하는 중…" : "계정 발급"}
          </Button>
        </form>
      )}
    </Card>
  );
}
