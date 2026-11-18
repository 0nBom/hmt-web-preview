"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { TextField } from "@/components/ui/TextField";
import type { AccountIssueRequest, Duty, DutyCode } from "@/lib/api/types";
import type { DescribedError } from "@/lib/school/errors";
import type { Role } from "@/lib/school/types";
import { RoleCheckList } from "./RoleCheckList";

const LOGIN_ID = /^[A-Za-z0-9._-]{3,64}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^[0-9+\-\s]{8,20}$/;
const EMPTY = { login_id: "", name: "", email: "", phone: "" };

/** 아이디·이름·이메일·연락처와 업무(서버), 역할(화면 전용)을 정하면 교직원 계정이 발급된다. */
export function StaffIssueForm({
  roles,
  duties,
  busy,
  error,
  onIssue,
}: {
  roles: Role[];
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

  const errors = {
    login_id: LOGIN_ID.test(form.login_id) ? undefined : "영문·숫자·._- 3~64자로 입력해 주세요.",
    name: form.name.trim().length >= 2 ? undefined : "이름을 2자 이상 입력해 주세요.",
    email: EMAIL.test(form.email) ? undefined : "이메일 형식을 확인해 주세요.",
    phone: PHONE.test(form.phone) ? undefined : "연락처를 숫자로 입력해 주세요.",
  };
  const roleError = touched && roleIds.length === 0 ? "역할을 하나 이상 골라 주세요." : undefined;
  const invalid = Object.values(errors).some(Boolean) || roleIds.length === 0;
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
      <h2 className="text-base font-bold text-ink">교직원 계정 발급</h2>
      <p className="mt-0.5 text-xs text-muted">받는 분의 정보를 입력하고 역할을 정해요.</p>

      {roles.length === 0 ? (
        <div className="mt-4">
          <Notice tone="warn" title="지정할 역할이 없어요">
            먼저{" "}
            <Link href="/school/roles" className="font-semibold underline">
              역할·권한
            </Link>
            에서 역할을 만들거나 기본 역할을 가져오세요.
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
              ...(dutyCodes.length > 0 ? { duty_codes: dutyCodes as DutyCode[] } : {}),
              role_ids: roleIds,
            });
            if (ok) {
              // 같은 교직원을 실수로 두 번 발급하지 않도록, 성공하면 입력을 비운다.
              setForm(EMPTY);
              setDutyCodes([]);
              setRoleIds([]);
              setTouched(false);
            }
          }}
        >
          <TextField id="staff-login-id" label="아이디" autoComplete="off" maxLength={64} {...field("login_id")} />
          <TextField id="staff-name" label="이름" autoComplete="off" maxLength={30} placeholder="교직원 이름" {...field("name")} />
          <TextField id="staff-email" label="이메일" type="email" autoComplete="off" maxLength={120} {...field("email")} />
          <TextField id="staff-phone" label="연락처" type="tel" autoComplete="off" maxLength={20} placeholder="010-0000-0000" {...field("phone")} />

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

          <RoleCheckList roles={roles} value={roleIds} onChange={setRoleIds} disabled={busy} error={roleError} />

          {error ? <Notice tone="error" title={error.title}>{error.message}</Notice> : null}

          <Button type="submit" variant="primary" className="w-full" disabled={busy}>
            {busy ? "발급하는 중…" : "계정 발급"}
          </Button>
        </form>
      )}
    </Card>
  );
}
