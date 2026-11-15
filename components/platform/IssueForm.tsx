"use client";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { SearchableSelect, type SelectOption } from "@/components/ui/SearchableSelect";
import type { DescribedError } from "@/lib/platform/errors";
import type { School } from "@/lib/platform/types";

/** 학교 선택만으로 학교 관리자 계정을 발급한다. 아이디는 영문 학교 코드 + 2자리 숫자로 서버가 만든다. */
export function IssueForm({
  schools,
  loading,
  schoolCode,
  issuing,
  error,
  onSelect,
  onIssue,
}: {
  schools: School[];
  loading: boolean;
  schoolCode: string | null;
  issuing: boolean;
  error: DescribedError | null;
  onSelect: (code: string) => void;
  onIssue: () => void;
}) {
  const options: SelectOption[] = schools.map((s) => ({
    value: s.code,
    label: s.name,
    hint: s.next_login_id ? `${s.code} · 다음 아이디 ${s.next_login_id}` : s.code,
    disabled: s.next_login_id === null,
    disabledReason: s.next_login_id === null ? "발급 한도" : undefined,
  }));
  const school = schools.find((s) => s.code === schoolCode) ?? null;

  return (
    <Card className="p-[18px]">
      <h2 className="text-base font-bold text-ink">학교 관리자 계정 발급</h2>
      <p className="mt-0.5 text-xs text-muted">학교만 고르면 아이디가 만들어져요.</p>

      <form
        className="mt-4 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (school && !issuing) onIssue();
        }}
      >
        <SearchableSelect
          label="학교"
          options={options}
          value={schoolCode}
          onChange={onSelect}
          loading={loading}
          disabled={loading || issuing}
          placeholder="학교 이름이나 영문 코드로 검색"
        />

        <div className="rounded-[10px] bg-canvas px-3.5 py-3" aria-live="polite">
          <p className="text-xs text-muted">발급될 아이디</p>
          <p className="mt-0.5 font-mono text-[15px] font-bold text-ink">
            {school?.next_login_id ?? <span className="font-sans text-[13px] font-normal text-muted">학교를 선택해 주세요</span>}
          </p>
          {school ? (
            <p className="mt-1 text-xs text-muted">
              영문 코드 <b className="font-mono text-ink-2">{school.code}</b>
              {school.code !== school.code.toLowerCase() ? " (아이디는 소문자로 만들어요)" : ""} + 순번 · 이 학교에 {school.issued}개 발급됨
            </p>
          ) : null}
        </div>

        {error ? <Notice tone="error" title={error.title}>{error.message}</Notice> : null}

        <Button type="submit" variant="primary" className="w-full" disabled={!school || issuing || loading}>
          {issuing ? "발급하는 중…" : "계정 발급"}
        </Button>
      </form>
    </Card>
  );
}
