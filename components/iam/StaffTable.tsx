"use client";

import { Fragment, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { ACCOUNT_STATE } from "@/lib/api/labels";
import type { DescribedError } from "@/lib/school/errors";
import type { Role, StaffAccount } from "@/lib/school/types";
import { RoleCheckList } from "./RoleCheckList";
import { RoleChips } from "./RoleChips";

/** 교직원 계정 목록. "역할 변경"을 누르면 그 줄 아래에서 역할을 다시 체크한다. */
export function StaffTable({
  staff,
  roles,
  busy,
  error,
  onSetRoles,
  onSuspend,
  onResume,
  onReissue,
}: {
  staff: StaffAccount[];
  roles: Role[];
  busy: boolean;
  error: DescribedError | null;
  /** 저장에 성공하면 true */
  onSetRoles: (loginId: string, roleIds: string[]) => Promise<boolean>;
  onSuspend: (userId: string) => void;
  onResume: (userId: string) => void;
  onReissue: (account: StaffAccount) => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<string[]>([]);

  const open = (a: StaffAccount) => {
    setEditing(a.login_id);
    // 이미 지워진 역할 id는 빼고 시작한다.
    setDraft(a.role_ids.filter((id) => roles.some((r) => r.id === id)));
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader title="교직원 계정" aside={`${staff.length}개`} />
      {staff.length === 0 ? (
        <p className="border-t border-line-soft px-4 py-8 text-center text-[13px] text-muted">
          아직 발급한 교직원 계정이 없어요.
        </p>
      ) : (
        <div className="max-h-[640px] overflow-auto">
          <table className="w-full border-collapse text-[13px]">
            <thead className="sticky top-0 z-10">
              <tr className="bg-th text-xs font-semibold text-muted">
                {["이름", "아이디", "역할", "상태", ""].map((h, i) => (
                  <th key={i} scope="col" className="whitespace-nowrap px-4 py-2.5 text-left">
                    {h || <span className="sr-only">관리</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {staff.map((a) => {
                const isEditing = editing === a.login_id;
                return (
                  <Fragment key={a.user_id}>
                    <tr className={`border-t border-line-soft ${isEditing ? "bg-brand-row" : ""}`}>
                      <th scope="row" className="whitespace-nowrap px-4 py-3 text-left text-sm font-bold text-ink">
                        {a.name ?? "-"}
                      </th>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-ink">{a.login_id}</td>
                      <td className="px-4 py-3">
                        <RoleChips roleIds={a.role_ids} roles={roles} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <Badge tone={ACCOUNT_STATE[a.state].tone}>{ACCOUNT_STATE[a.state].label}</Badge>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex gap-1.5">
                          <Button
                            size="sm"
                            disabled={busy}
                            aria-expanded={isEditing}
                            onClick={() => (isEditing ? setEditing(null) : open(a))}
                          >
                            {isEditing ? "닫기" : "역할 변경"}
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
                        <td colSpan={5} className="px-4 pb-4">
                          <div className="max-w-[560px] space-y-3">
                            <RoleCheckList
                              roles={roles}
                              value={draft}
                              onChange={setDraft}
                              disabled={busy}
                              error={draft.length === 0 ? "역할을 하나 이상 골라 주세요." : undefined}
                            />
                            {error ? <Notice tone="error" title={error.title}>{error.message}</Notice> : null}
                            <div className="flex gap-2">
                              <Button
                                variant="primary"
                                disabled={busy || draft.length === 0}
                                onClick={async () => {
                                  if (await onSetRoles(a.login_id, draft)) setEditing(null);
                                }}
                              >
                                {busy ? "저장하는 중…" : "역할 저장"}
                              </Button>
                              <Button disabled={busy} onClick={() => setEditing(null)}>
                                취소
                              </Button>
                            </div>
                          </div>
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
