"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { SearchableSelect, type SelectOption } from "@/components/ui/SearchableSelect";
import { SuggestLoginId } from "@/components/ui/SuggestLoginId";
import { TextField } from "@/components/ui/TextField";
import { suggestSchoolAdminLoginId } from "@/lib/api/endpoints";
import { normalizePhone, validateContact } from "@/lib/api/validate";
import type { DescribedError } from "@/lib/api/errors";
import type { AccountContact, School } from "@/lib/api/types";


/** 관할 학교를 고르고 학교 관리자 계정(아이디·이름·이메일·연락처)을 발급한다. */
export function IssueForm({
  schools,
  loading,
  schoolId,
  busy,
  error,
  onSelect,
  onIssue,
}: {
  schools: School[];
  loading: boolean;
  schoolId: string | null;
  busy: boolean;
  error: DescribedError | null;
  onSelect: (id: string) => void;
  /** 발급에 성공하면 true */
  onIssue: (input: AccountContact) => Promise<boolean>;
}) {
  const [form, setForm] = useState({ login_id: "", name: "", email: "", phone: "" });
  const [touched, setTouched] = useState(false);
  const options: SelectOption[] = schools.map((s) => ({ value: s.school_id, label: s.name, hint: `학교 ID ${s.school_id}` }));

  const errors = validateContact(form);

  const invalid = Object.values(errors).some(Boolean);
  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value })),
    error: touched ? errors[key] : undefined,
    disabled: busy,
  });

  return (
    <Card className="p-[18px]">
      <h2 className="text-base font-bold text-ink">학교 관리자 계정 발급</h2>
      <p className="mt-0.5 text-xs text-muted">학교를 고르고, 받는 분의 정보를 입력해요.</p>

      <form
        noValidate
        className="mt-4 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setTouched(true);
          if (!schoolId || invalid || busy) return;
          if (await onIssue({ ...form, name: form.name.trim(), phone: normalizePhone(form.phone) })) {
            setForm({ login_id: "", name: "", email: "", phone: "" });
            setTouched(false);
          }
        }}
      >
        <SearchableSelect
          label="학교"
          options={options}
          value={schoolId}
          onChange={onSelect}
          loading={loading}
          disabled={loading || busy}
          placeholder="학교 이름으로 검색"
        />
        <TextField id="admin-login-id" label="아이디" autoComplete="off" maxLength={64} hint={schoolId ? undefined : "학교를 고르면 아이디를 추천받을 수 있어요"} action={<SuggestLoginId disabled={busy || !schoolId} fetchSuggestion={() => suggestSchoolAdminLoginId(schoolId!)} onPick={(id) => setForm((f) => ({ ...f, login_id: id }))} />} {...field("login_id")} />
        <TextField id="admin-name" label="이름" autoComplete="off" maxLength={50} {...field("name")} />
        <TextField id="admin-email" label="이메일" type="email" autoComplete="off" maxLength={120} {...field("email")} />
        <TextField id="admin-phone" label="연락처" type="tel" autoComplete="off" maxLength={13} placeholder="01012345678" inputMode="numeric" {...field("phone")} />

        {error ? <Notice tone="error" title={error.title}>{error.message}</Notice> : null}

        <Button type="submit" variant="primary" className="w-full" disabled={!schoolId || busy || loading}>
          {busy ? "발급하는 중…" : "계정 발급"}
        </Button>
      </form>
    </Card>
  );
}
