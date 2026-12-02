"use client";

import { Fragment, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { AccountFilterBar, type AccountFilterValue } from "@/components/ui/AccountFilterBar";
import { Notice } from "@/components/ui/Notice";
import { ACCOUNT_STATE } from "@/lib/api/labels";
import type { DescribedError } from "@/lib/school/errors";
import { describeError } from "@/lib/school/errors";
import type { StaffAccess, StaffRole } from "@/lib/api/types";
import type { StaffAccount } from "@/lib/school/types";
import { RoleCheckList } from "./RoleCheckList";

/** 교직원 계정 목록. "역할"을 누르면 그 줄 아래에서 계정의 역할을 서버에서 불러와 다시 체크한다. */
export function StaffTable({
  staff,
  roles,
  allRoles,
  labels,
  busy,
  error,
  onLoadAccess,
  onSaveAccess,
  onSuspend,
  onResume,
  onReissue,
  filter,
  truncated,
  onFilter,
}: {
  staff: StaffAccount[];
  /** 지정할 수 있는 역할(사용 중인 것) */
  roles: StaffRole[];
  /** 비활성 역할까지 모두(계정이 가진 역할 이름을 찾을 때) */
  allRoles: StaffRole[];
  labels: Record<string, string>;
  busy: boolean;
  error: DescribedError | null;
  onLoadAccess: (userId: string) => Promise<StaffAccess>;
  /** 저장에 성공하면 true */
  onSaveAccess: (access: StaffAccess, roleIds: string[]) => Promise<boolean>;
  onSuspend: (userId: string) => void;
  onResume: (userId: string) => void;
  onReissue: (account: StaffAccount) => void;
  filter: AccountFilterValue;
  truncated: boolean;
  onFilter: (next: AccountFilterValue) => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);

  return (
    <Card className="overflow-hidden">
      <CardHeader title="교직원 계정" aside={`${staff.length}개`} />
      <AccountFilterBar value={filter} disabled={busy} onApply={onFilter} />
      {truncated ? (
        <p role="status" className="border-t border-line-soft bg-warn-soft px-4 py-2 text-xs text-warn-ink">
          계정이 너무 많아 일부만 보여요. 아이디 검색이나 상태로 좁혀 주세요.
        </p>
      ) : null}
      {staff.length === 0 ? (
        <p className="border-t border-line-soft px-4 py-8 text-center text-[13px] text-muted">
          조건에 맞는 교직원 계정이 없어요.
        </p>
      ) : (
        <div className="max-h-[640px] overflow-auto">
          <table className="w-full border-collapse text-[13px]">
            <thead className="sticky top-0 z-10">
              <tr className="bg-th text-xs font-semibold text-muted">
                {["이름", "아이디", "상태", ""].map((h, i) => (
                  <th key={i} scope="col" className="whitespace-nowrap px-4 py-2.5 text-left">
                    {h || <span className="sr-only">관리</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {staff.map((a) => {
                const isEditing = editing === a.user_id;
                return (
                  <Fragment key={a.user_id}>
                    <tr className={`border-t border-line-soft ${isEditing ? "bg-brand-row" : ""}`}>
                      <th scope="row" className="whitespace-nowrap px-4 py-3 text-left text-sm font-bold text-ink">
                        {a.name ?? "-"}
                      </th>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-ink">{a.login_id}</td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <Badge tone={ACCOUNT_STATE[a.state].tone}>{ACCOUNT_STATE[a.state].label}</Badge>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex gap-1.5">
                          <Button
                            size="sm"
                            disabled={busy}
                            aria-expanded={isEditing}
                            onClick={() => setEditing(isEditing ? null : a.user_id)}
                          >
                            {isEditing ? "닫기" : "역할"}
                          </Button>
                          {a.state === "PENDING" ? (
                            <Button size="sm" disabled={busy} onClick={() => onReissue(a)}>
                              코드 재발급
                            </Button>
                          ) : null}
                          {a.state === "ACTIVE" ? (
                            <Button size="sm" disabled={busy} onClick={() => onSuspend(a.user_id)}>
                              정지
                            </Button>
                          ) : null}
                          {a.state === "SUSPENDED" ? (
                            <Button size="sm" disabled={busy} onClick={() => onResume(a.user_id)}>
                              재개
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                    {isEditing ? (
                      <tr className="bg-brand-row">
                        <td colSpan={4} className="px-4 pb-4">
                          <AccessEditor
                            account={a}
                            roles={roles}
                            allRoles={allRoles}
                            labels={labels}
                            busy={busy}
                            error={error}
                            onLoad={onLoadAccess}
                            onSave={onSaveAccess}
                            onClose={() => setEditing(null)}
                          />
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

/** 한 계정의 역할을 서버에서 불러와 고치고 저장한다. 개별 권한(예외)은 건드리지 않는다. */
function AccessEditor({
  account,
  roles,
  allRoles,
  labels,
  busy,
  error,
  onLoad,
  onSave,
  onClose,
}: {
  account: StaffAccount;
  roles: StaffRole[];
  allRoles: StaffRole[];
  labels: Record<string, string>;
  busy: boolean;
  error: DescribedError | null;
  onLoad: (userId: string) => Promise<StaffAccess>;
  onSave: (access: StaffAccess, roleIds: string[]) => Promise<boolean>;
  onClose: () => void;
}) {
  const [access, setAccess] = useState<StaffAccess | null>(null);
  const [loadError, setLoadError] = useState<DescribedError | null>(null);
  const [draft, setDraft] = useState<string[]>([]);

  useEffect(() => {
    let alive = true;
    onLoad(account.user_id).then(
      (a) => {
        if (!alive) return;
        setAccess(a);
        setDraft(a.role_ids);
      },
      (e) => alive && setLoadError(describeError(e)),
    );
    return () => {
      alive = false;
    };
  }, [account.user_id, onLoad]);

  if (loadError) return <Notice tone="error" title={loadError.title}>{loadError.message}</Notice>;
  if (!access) return <p role="status" className="py-3 text-xs text-muted">역할을 불러오는 중이에요…</p>;

  // 지금 지정돼 있지만 비활성인 역할도 목록에 보여, 실수로 빠지지 않게 한다.
  const inactive = allRoles.filter((r) => !r.active && access.role_ids.includes(r.id));
  const options = [...roles, ...inactive];
  const dirty = draft.length !== access.role_ids.length || draft.some((id) => !access.role_ids.includes(id));

  return (
    <div className="max-w-[560px] space-y-3">
      <RoleCheckList roles={options} labels={labels} value={draft} onChange={setDraft} disabled={busy} />
      {inactive.length > 0 ? <p className="text-xs text-muted">비활성 역할: {inactive.map((r) => r.name).join(", ")}</p> : null}
      {access.overrides.length > 0 ? (
        <p className="text-xs text-muted">이 계정에는 역할과 별개로 지정된 개별 권한 {access.overrides.length}개가 있어요. 그대로 유지돼요.</p>
      ) : null}
      {error ? <Notice tone="error" title={error.title}>{error.message}</Notice> : null}
      <div className="flex gap-2">
        <Button
          variant="primary"
          disabled={busy || !dirty}
          onClick={async () => {
            if (await onSave(access, draft)) onClose();
          }}
        >
          {busy ? "저장하는 중…" : "역할 저장"}
        </Button>
        <Button disabled={busy} onClick={onClose}>취소</Button>
      </div>
    </div>
  );
}
