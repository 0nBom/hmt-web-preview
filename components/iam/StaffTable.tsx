"use client";

import { Fragment, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Card, CardHeader } from "@/components/ui/Card";
import { AccountFilterBar, type AccountFilterValue } from "@/components/ui/AccountFilterBar";
import { ACCOUNT_STATE } from "@/lib/api/labels";
import { describeError } from "@/lib/school/errors";
import { SCHOOL_ROLE_LABEL, RECORD_SCOPE_LABEL } from "@/lib/api/labels";
import type { StaffAccess } from "@/lib/api/types";
import type { StaffAccount } from "@/lib/school/types";

/** 교직원 계정 목록. "권한 보기"를 누르면 그 줄 아래에 계정의 학교 역할과 열람 범위를 서버에서 불러와 보여 준다(읽기 전용). */
export function StaffTable({
  staff,
  busy,
  onLoadAccess,
  onSuspend,
  onResume,
  onDelete,
  deleteError,
  onDeleteOpen,
  onReissue,
  onResetDevice,
  filter,
  truncated,
  onFilter,
}: {
  staff: StaffAccount[];
  busy: boolean;
  onLoadAccess: (userId: string) => Promise<StaffAccess>;
  onSuspend: (userId: string) => void;
  onResume: (userId: string) => void;
  /** 계정을 삭제한다. 성공하면 true */
  onDelete: (userId: string) => Promise<boolean>;
  deleteError: string | null;
  /** 삭제 모달을 열 때 이전 오류를 지운다 */
  onDeleteOpen: () => void;
  onReissue: (account: StaffAccount) => void;
  /** 휴대폰을 바꾼 교사의 기기를 해제한다 */
  onResetDevice: (account: StaffAccount) => void;
  filter: AccountFilterValue;
  truncated: boolean;
  onFilter: (next: AccountFilterValue) => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<StaffAccount | null>(null);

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
                            {isEditing ? "닫기" : "권한 보기"}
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
                          {a.state === "ACTIVE" ? (
                            <Button
                              size="sm"
                              disabled={busy}
                              onClick={() => {
                                if (window.confirm(`${a.name ?? a.login_id} 선생님의 등록된 기기를 해제할까요?\n로그인이 풀리고, 새 휴대폰에서 다시 등록해야 해요.`)) onResetDevice(a);
                              }}
                            >
                              기기 초기화
                            </Button>
                          ) : null}
                          {a.state === "SUSPENDED" ? (
                            <Button size="sm" disabled={busy} onClick={() => onResume(a.user_id)}>
                              재개
                            </Button>
                          ) : null}
                          <Button size="sm" disabled={busy} onClick={() => { onDeleteOpen(); setDeleting(a); }} className="!border-danger !text-danger">
                            삭제
                          </Button>
                        </div>
                      </td>
                    </tr>
                    {isEditing ? (
                      <tr className="bg-brand-row">
                        <td colSpan={4} className="px-4 pb-4">
                          <AccessView account={a} onLoad={onLoadAccess} />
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
      <ConfirmDialog
        open={deleting !== null}
        title="실제로 삭제하실 건가요?"
        confirmLabel="삭제"
        busy={busy}
        error={deleteError}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          const ok = await onDelete(deleting.user_id);
          if (ok) setDeleting(null);
        }}
      >
        <p>
          <strong>{deleting?.name ?? deleting?.login_id}</strong> 선생님의 계정을 삭제해요. 삭제한 계정은 다시 살릴 수 없어요.
          이 계정으로 쓴 기록은 그대로 남아요.
        </p>
      </ConfirmDialog>
    </Card>
  );
}

/** 한 계정의 학교 역할과 열람 범위를 서버에서 불러와 보여 준다. 역할은 담당 업무로 정해져서 여기서 바꿀 수 없다. */
function AccessView({ account, onLoad }: { account: StaffAccount; onLoad: (userId: string) => Promise<StaffAccess> }) {
  const [access, setAccess] = useState<StaffAccess | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    onLoad(account.user_id).then(
      (a) => alive && setAccess(a),
      (e: unknown) => alive && setProblem(describeError(e).message),
    );
    return () => {
      alive = false;
    };
  }, [account.user_id, onLoad]);

  if (problem) return <p role="alert" className="py-3 text-xs text-danger">{problem}</p>;
  if (!access) return <p role="status" className="py-3 text-xs text-muted">권한을 불러오는 중이에요…</p>;
  const rows: [string, string][] = [
    ["학교 역할", access.school_role ? SCHOOL_ROLE_LABEL[access.school_role] : "없음"],
    ["학생 기록 열람", RECORD_SCOPE_LABEL[access.student_record_scope]],
    ["관찰 기록 작성", access.can_write_observations ? "가능" : "불가"],
    ["회의 소집", access.can_convene_meetings ? "가능" : "불가"],
    ["위기 알림 전체 수신", access.receives_all_crisis_alerts ? "받음" : "안 받음"],
  ];
  return (
    <div className="pt-3">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13px]">
        {rows.map(([k, v]) => (
          <Fragment key={k}>
            <dt className="text-muted">{k}</dt>
            <dd className="font-semibold text-ink">{v}</dd>
          </Fragment>
        ))}
      </dl>
      <p className="mt-2 text-xs text-muted">학교 역할은 담당 업무(담임·학맞통 담당자·교감 등)에 따라 정해져요. 업무가 바뀌면 다음 요청부터 바로 반영돼요.</p>
    </div>
  );
}
