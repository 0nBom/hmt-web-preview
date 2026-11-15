"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { TextField } from "@/components/ui/TextField";
import type { DescribedError } from "@/lib/school/errors";
import { nextStaffLoginId } from "@/lib/school/loginId";
import type { Role, SchoolContext, StaffAccount } from "@/lib/school/types";
import { RoleCheckList } from "./RoleCheckList";

/** 이름과 역할만 정하면 교직원 계정이 발급된다. 아이디(영문 코드-t+3자리)는 서버가 만든다. */
export function StaffIssueForm({
  context,
  roles,
  staff,
  busy,
  error,
  onIssue,
}: {
  context: SchoolContext | null;
  roles: Role[];
  staff: StaffAccount[];
  busy: boolean;
  error: DescribedError | null;
  /** 발급에 성공하면 true */
  onIssue: (input: { name: string; role_ids: string[] }) => Promise<boolean>;
}) {
  const [name, setName] = useState("");
  const [roleIds, setRoleIds] = useState<string[]>([]);
  const [touched, setTouched] = useState(false);

  const nameError = touched && name.trim().length < 2 ? "이름을 2자 이상 입력해 주세요." : undefined;
  const roleError = touched && roleIds.length === 0 ? "역할을 하나 이상 골라 주세요." : undefined;
  const expected = context ? nextStaffLoginId(context.school.code, staff.map((s) => s.login_id)) : null;

  return (
    <Card className="p-[18px]">
      <h2 className="text-base font-bold text-ink">교직원 계정 발급</h2>
      <p className="mt-0.5 text-xs text-muted">이름과 역할만 정하면 돼요. 아이디는 자동으로 만들어져요.</p>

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
            if (name.trim().length < 2 || roleIds.length === 0 || busy) return;
            if (await onIssue({ name: name.trim(), role_ids: roleIds })) {
              // 같은 교직원을 실수로 두 번 발급하지 않도록, 성공하면 입력을 비운다.
              setName("");
              setRoleIds([]);
              setTouched(false);
            }
          }}
        >
          <TextField
            id="staff-name"
            label="이름"
            value={name}
            maxLength={30}
            onChange={(e) => setName(e.target.value)}
            error={nameError}
            disabled={busy}
            autoComplete="off"
            placeholder="교직원 이름"
          />
          <RoleCheckList roles={roles} value={roleIds} onChange={setRoleIds} disabled={busy} error={roleError} />

          <div className="rounded-[10px] bg-canvas px-3.5 py-3" aria-live="polite">
            <p className="text-xs text-muted">발급될 아이디 (예상)</p>
            <p className="mt-0.5 font-mono text-[15px] font-bold text-ink">{expected ?? "발급 한도에 도달했어요"}</p>
          </div>

          {error ? <Notice tone="error" title={error.title}>{error.message}</Notice> : null}

          <Button type="submit" variant="primary" className="w-full" disabled={busy}>
            {busy ? "발급하는 중…" : "계정 발급"}
          </Button>
        </form>
      )}
    </Card>
  );
}
