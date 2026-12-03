"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { TextField } from "@/components/ui/TextField";
import type { AccountIssueRequest, Duty, DutyCode, StaffRole, StudentListClass } from "@/lib/api/types";
import { normalizePhone, validateContact } from "@/lib/api/validate";
import type { DescribedError } from "@/lib/school/errors";
import { RoleCheckList } from "./RoleCheckList";

const EMPTY = { login_id: "", name: "", email: "", phone: "" };

/** 교직원 한 명 발급: 아이디·이름·이메일·연락처와 역할을 정하면 명단 없이 계정이 만들어진다. */
export function StaffIssueForm({
  roles,
  labels,
  duties,
  busy,
  error,
  onIssue,
}: {
  roles: StaffRole[];
  labels: Record<string, string>;
  duties: Duty[];
  busy: boolean;
  error: DescribedError | null;
  /** 발급에 성공하면 true */
  onIssue: (input: AccountIssueRequest & { role_ids: string[] }) => Promise<boolean>;
}) {
  const [form, setForm] = useState(EMPTY);
  const [dutyCodes, setDutyCodes] = useState<string[]>([]);
  const [roleIds, setRoleIds] = useState<string[]>([]);
  const [touched, setTouched] = useState(false);
  /** 담임 업무일 때 맡는 학년·반 */
  const [homeroom, setHomeroom] = useState({ grade: "", class_no: "" });
  /** 학생 목록을 볼 수 있는 범위(학년, 반은 비우면 학년 전체). 선택 */
  const [scope, setScope] = useState<Array<{ grade: string; class_no: string }>>([]);

  const errors = validateContact(form);

  const isHomeroom = dutyCodes.includes("HOMEROOM");
  const gradeOk = /^[1-6]$/.test(homeroom.grade);
  const classOk = /^\d{1,2}$/.test(homeroom.class_no) && Number(homeroom.class_no) >= 1 && Number(homeroom.class_no) <= 50;
  const scopeOk = scope.every((r) => /^[1-6]$/.test(r.grade) && (r.class_no === "" || (/^\d{1,2}$/.test(r.class_no) && Number(r.class_no) >= 1 && Number(r.class_no) <= 50)));
  const roleError = touched && roleIds.length === 0 ? "역할을 하나 이상 골라 주세요." : undefined;
  const invalid = Object.values(errors).some(Boolean) || roleIds.length === 0 || (isHomeroom && !(gradeOk && classOk)) || !scopeOk;
  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value })),
    error: touched ? errors[key] : undefined,
    disabled: busy,
  });
  const toggleDuty = (code: string) =>
    setDutyCodes((list) => (list.includes(code) ? list.filter((c) => c !== code) : [...list, code]));

  return (
    <Card className="p-[18px]">
      <h2 className="text-base font-bold text-ink">한 명 발급</h2>
      <p className="mt-0.5 text-xs text-muted">이름·연락처·이메일을 입력하고 역할을 골라요. 교직원 명단은 필요 없어요.</p>

      {roles.length === 0 ? (
        <div className="mt-4">
          <Notice tone="warn" title="지정할 역할이 없어요">
            먼저{" "}
            <Link href="/school/roles" className="font-semibold underline">
              역할·권한
            </Link>
            에서 역할을 먼저 만들어 주세요.
          </Notice>
        </div>
      ) : (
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
              ...(dutyCodes.length > 0 ? { duty_codes: dutyCodes as DutyCode[] } : {}),
              ...(isHomeroom ? { grade: Number(homeroom.grade), class_no: Number(homeroom.class_no) } : {}),
              ...(scope.length > 0
                ? {
                    student_list_classes: scope.map(
                      (r): StudentListClass => ({ grade: Number(r.grade), ...(r.class_no ? { class_no: Number(r.class_no) } : {}) }),
                    ),
                  }
                : {}),
              role_ids: roleIds,
            });
            if (ok) {
              // 같은 교직원을 실수로 두 번 발급하지 않도록, 성공하면 입력을 비운다.
              setForm(EMPTY);
              setDutyCodes([]);
              setHomeroom({ grade: "", class_no: "" });
              setScope([]);
              setRoleIds([]);
              setTouched(false);
            }
          }}
        >
          <TextField id="staff-login-id" label="아이디" autoComplete="off" maxLength={64} {...field("login_id")} />
          <TextField id="staff-name" label="이름" autoComplete="off" maxLength={50} placeholder="교직원 이름" {...field("name")} />
          <TextField id="staff-email" label="이메일" type="email" autoComplete="off" maxLength={120} {...field("email")} />
          <TextField id="staff-phone" label="연락처" type="tel" autoComplete="off" maxLength={13} placeholder="01012345678" inputMode="numeric" {...field("phone")} />

          <RoleCheckList roles={roles} labels={labels} value={roleIds} onChange={setRoleIds} disabled={busy} error={roleError} />

          <details open={touched && ((isHomeroom && !(gradeOk && classOk)) || !scopeOk) ? true : undefined} className="rounded-[12px] border border-line px-3.5 py-2.5">
            <summary className="cursor-pointer text-[13px] font-semibold text-ink">
              담당 업무·학생 목록 범위 <span className="font-normal text-muted">(선택)</span>
            </summary>
            <div className="mt-3 space-y-4">
          {duties.length > 0 ? (
            <fieldset>
              <legend className="mb-1.5 text-[13px] font-semibold text-ink">
                담당 업무 <span className="font-normal text-muted">(선택)</span>
              </legend>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                {duties.map((d) => (
                  <label key={d.code} className="flex items-center gap-1.5 text-[13px] text-ink-2">
                    <input
                      type="checkbox"
                      className="size-4 accent-brand"
                      checked={dutyCodes.includes(d.code)}
                      disabled={busy}
                      onChange={() => toggleDuty(d.code)}
                    />
                    {d.label}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}

          {isHomeroom ? (
            <div>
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

          <fieldset>
            <legend className="mb-1.5 text-[13px] font-semibold text-ink">
              학생 목록 범위 <span className="font-normal text-muted">(선택)</span>
            </legend>
            <p className="mb-2 text-xs text-muted">이 교직원이 학생 목록에서 볼 수 있는 학년·반이에요. 반을 비우면 그 학년 전체예요.</p>
            <ul className="space-y-2">
              {scope.map((r, i) => (
                <li key={i} className="flex items-center gap-2">
                  <input aria-label={`범위 ${i + 1} 학년`} inputMode="numeric" maxLength={1} placeholder="학년" value={r.grade} disabled={busy}
                    onChange={(e) => setScope((l) => l.map((x, j) => (j === i ? { ...x, grade: e.target.value } : x)))}
                    className="h-9 w-16 rounded-[9px] border border-line bg-surface px-2.5 text-[13px] focus-visible:outline-2 focus-visible:outline-brand" />
                  <input aria-label={`범위 ${i + 1} 반`} inputMode="numeric" maxLength={2} placeholder="반(선택)" value={r.class_no} disabled={busy}
                    onChange={(e) => setScope((l) => l.map((x, j) => (j === i ? { ...x, class_no: e.target.value } : x)))}
                    className="h-9 w-24 rounded-[9px] border border-line bg-surface px-2.5 text-[13px] focus-visible:outline-2 focus-visible:outline-brand" />
                  <Button size="sm" disabled={busy} onClick={() => setScope((l) => l.filter((_, j) => j !== i))}>삭제</Button>
                </li>
              ))}
            </ul>
            {touched && !scopeOk ? <p role="alert" className="mt-1 text-xs text-danger">학년은 1~6, 반은 1~50으로 입력해 주세요.</p> : null}
            <Button size="sm" className="mt-2" disabled={busy || scope.length >= 300} onClick={() => setScope((l) => [...l, { grade: "", class_no: "" }])}>
              범위 추가
            </Button>
          </fieldset>
            </div>
          </details>

          {error ? <Notice tone="error" title={error.title}>{error.message}</Notice> : null}

          <Button type="submit" variant="primary" className="w-full" disabled={busy}>
            {busy ? "발급하는 중…" : "계정 발급"}
          </Button>
        </form>
      )}
    </Card>
  );
}
