"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { TextField } from "@/components/ui/TextField";
import type { DescribedError } from "@/lib/school/errors";
import type { PermissionId } from "@/lib/school/permissions";
import type { Role, RoleInput } from "@/lib/school/types";
import { PermissionPicker } from "./PermissionPicker";

const NAME_MAX = 30;
const DESCRIPTION_MAX = 200;

/**
 * 역할 만들기·수정. `role`이 없으면 새 역할이다.
 * 부모가 role.id(또는 "new")를 key로 줘서 다른 역할을 고르면 입력이 초기화된다.
 */
export function RoleEditor({
  role,
  busy,
  error,
  onSave,
  onDelete,
}: {
  role: Role | null;
  busy: boolean;
  error: DescribedError | null;
  onSave: (input: RoleInput) => void;
  onDelete?: (role: Role) => void;
}) {
  const [name, setName] = useState(role?.name ?? "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [permissions, setPermissions] = useState<PermissionId[]>(role?.permissions ?? []);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [touched, setTouched] = useState(false);

  const nameError = touched && name.trim().length === 0 ? "역할 이름을 입력해 주세요." : undefined;
  const permissionError = touched && permissions.length === 0 ? "권한을 하나 이상 골라 주세요." : undefined;

  const dirty =
    !role ||
    name.trim() !== role.name ||
    description.trim() !== role.description ||
    permissions.length !== role.permissions.length ||
    permissions.some((p) => !role.permissions.includes(p));

  const inUse = (role?.member_count ?? 0) > 0;

  return (
    <Card className="p-[18px]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-ink">{role ? role.name : "새 역할 만들기"}</h2>
          <p className="mt-0.5 text-xs text-muted">
            {role
              ? `${role.member_count}명에게 지정돼 있어요${role.template_key ? " · 기본 제공 역할에서 시작했어요" : ""}`
              : "이름을 정하고 권한을 체크해요. 만든 뒤 교직원 계정에 지정할 수 있어요."}
          </p>
        </div>
      </div>

      <form
        noValidate
        className="mt-4 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          setTouched(true);
          if (!name.trim() || permissions.length === 0) return;
          onSave({ name: name.trim(), description: description.trim(), permissions });
        }}
      >
        <TextField
          id="role-name"
          label="역할 이름"
          value={name}
          maxLength={NAME_MAX}
          onChange={(e) => setName(e.target.value)}
          error={nameError}
          disabled={busy}
          autoComplete="off"
          placeholder="예: 진로 상담 교사"
        />
        <div>
          <label htmlFor="role-description" className="mb-1.5 block text-[13px] font-semibold text-ink">
            설명 (선택)
          </label>
          <textarea
            id="role-description"
            value={description}
            maxLength={DESCRIPTION_MAX}
            onChange={(e) => setDescription(e.target.value)}
            disabled={busy}
            rows={2}
            className="w-full resize-none rounded-[10px] border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-brand disabled:bg-canvas"
            placeholder="이 역할이 하는 일을 적어 두면 계정에 지정할 때 도움이 돼요."
          />
        </div>

        <PermissionPicker value={permissions} onChange={setPermissions} disabled={busy} error={permissionError} />

        {error ? <Notice tone="error" title={error.title}>{error.message}</Notice> : null}

        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" variant="primary" disabled={busy || (!!role && !dirty)}>
            {busy ? "저장하는 중…" : role ? "변경 저장" : "역할 만들기"}
          </Button>
          {role && onDelete ? (
            confirmingDelete ? (
              <span className="flex items-center gap-2">
                <span className="text-xs text-danger">정말 삭제할까요?</span>
                <Button
                  disabled={busy}
                  className="border-danger text-danger hover:bg-danger-soft"
                  onClick={() => {
                    setConfirmingDelete(false);
                    onDelete(role);
                  }}
                >
                  삭제
                </Button>
                <Button disabled={busy} onClick={() => setConfirmingDelete(false)}>
                  취소
                </Button>
              </span>
            ) : (
              <Button disabled={busy || inUse} onClick={() => setConfirmingDelete(true)} aria-describedby={inUse ? "role-delete-hint" : undefined}>
                역할 삭제
              </Button>
            )
          ) : null}
        </div>
        {inUse ? (
          <p id="role-delete-hint" className="text-xs text-muted">
            이 역할을 쓰는 교직원 계정 {role?.member_count}개가 있어 삭제할 수 없어요. 계정에서 역할을 먼저 빼 주세요.
          </p>
        ) : null}
      </form>
    </Card>
  );
}
