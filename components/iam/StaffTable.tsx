"use client";

import { Fragment, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { AccountFilterBar, type AccountFilterValue } from "@/components/ui/AccountFilterBar";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { AccountContactCard } from "./AccountContactCard";
import { SortHeader } from "@/components/ui/SortHeader";
import { useSort } from "@/hooks/useSort";
import { ACCOUNT_STATE } from "@/lib/api/labels";
import { describeError } from "@/lib/school/errors";
import { SCHOOL_ROLE_LABEL, RECORD_SCOPE_LABEL } from "@/lib/api/labels";
import type { StaffAccess, StaffAccountBatchAction } from "@/lib/api/types";
import type { StaffAccount } from "@/lib/school/types";

const STATE_RANK: Record<string, number> = { ACTIVE: 0, PENDING: 1, SUSPENDED: 2 };
const SORT = {
  name: (a: StaffAccount) => a.name,
  login: (a: StaffAccount) => a.login_id,
  state: (a: StaffAccount) => [STATE_RANK[a.state] ?? 9, a.name],
};

/** 교직원 계정 목록. "권한 보기"를 누르면 그 줄 아래에 계정의 학교 역할과 열람 범위를 서버에서 불러와 보여 준다(읽기 전용). */
export function StaffTable({
  staff,
  busy,
  onLoadAccess,
  onSuspend,
  onResume,
  onDelete,
  onBatch,
  onReissue,
  onResetDevice,
  onResetPassword,
  filter,
  truncated,
  onFilter,
}: {
  staff: StaffAccount[];
  busy: boolean;
  onLoadAccess: (userId: string) => Promise<StaffAccess>;
  onSuspend: (userId: string) => void;
  onResume: (userId: string) => void;
  /** 활성화 대기·정지된 계정을 삭제한다 */
  onDelete: (userId: string) => void;
  /** 고른 계정을 한꺼번에 처리한다 */
  onBatch: (action: StaffAccountBatchAction, userIds: string[]) => Promise<boolean>;
  onReissue: (account: StaffAccount) => void;
  /** 휴대폰을 바꾼 교사의 기기를 초기화한다 */
  onResetDevice: (account: StaffAccount) => void;
  /** 비밀번호를 초기화하고 임시 비밀번호를 발급한다 */
  onResetPassword: (account: StaffAccount) => void;
  filter: AccountFilterValue;
  truncated: boolean;
  onFilter: (next: AccountFilterValue) => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const { sorted, sort, toggle: toggleSort } = useSort<StaffAccount, keyof typeof SORT>(staff, SORT);
  const dirOf = (k: keyof typeof SORT) => (sort?.key === k ? sort.dir : null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  // 목록이 바뀌어 사라진 계정은 선택에서 빠진다.
  const selected = staff.filter((a) => picked.has(a.user_id));
  const activeIds = selected.filter((a) => a.state === "ACTIVE").map((a) => a.user_id);
  const suspendedIds = selected.filter((a) => a.state === "SUSPENDED").map((a) => a.user_id);
  // 활성화 대기(PENDING)와 정지(SUSPENDED) 계정은 바로 삭제할 수 있다. 사용 중(ACTIVE)은 먼저 정지해야 한다.
  const deletableIds = selected.filter((a) => a.state === "PENDING" || a.state === "SUSPENDED").map((a) => a.user_id);
  const allPicked = staff.length > 0 && selected.length === staff.length;
  const toggle = (id: string) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const { confirm, dialog } = useConfirm();
  const run = async (action: StaffAccountBatchAction, ids: string[]) => {
    if (action === "delete") {
      const names = staff.filter((a) => ids.includes(a.user_id)).map((a) => a.name ?? a.login_id);
      const shown = names.slice(0, 5).join(", ") + (names.length > 5 ? ` 외 ${names.length - 5}개` : "");
      const ok = await confirm({
        title: `계정 ${ids.length}개를 삭제할까요?`,
        message: `${shown}\n삭제한 계정은 목록에서 사라져요.`,
        confirmLabel: `${ids.length}개 삭제`,
        tone: "danger",
      });
      if (!ok) return;
    }
    if (await onBatch(action, ids)) setPicked(new Set());
  };

  return (
    <Card className="overflow-clip">
      {dialog}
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
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="bg-th text-xs font-semibold text-muted">
                <th scope="col" className="w-10 px-4 py-2.5 text-left">
                  <input type="checkbox" aria-label="모든 계정 선택" checked={allPicked} disabled={busy} onChange={() => setPicked(allPicked ? new Set() : new Set(staff.map((a) => a.user_id)))} />
                </th>
                <SortHeader label="이름" dir={dirOf("name")} onSort={() => toggleSort("name")} />
                <SortHeader label="아이디" dir={dirOf("login")} onSort={() => toggleSort("login")} />
                <SortHeader label="상태" dir={dirOf("state")} onSort={() => toggleSort("state")} />
                <th scope="col" className="whitespace-nowrap px-4 py-2.5 text-left"><span className="sr-only">관리</span></th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((a) => {
                const isEditing = editing === a.user_id;
                return (
                  <Fragment key={a.user_id}>
                    <tr className={`border-t border-line-soft ${isEditing ? "bg-brand-row" : ""}`}>
                      <td className="px-4 py-3">
                        <input type="checkbox" aria-label={`${a.name ?? a.login_id} 선택`} checked={picked.has(a.user_id)} disabled={busy} onChange={() => toggle(a.user_id)} />
                      </td>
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
                                void confirm({
                                  title: `${a.name ?? a.login_id} 선생님의 기기를 초기화할까요?`,
                                  message: "로그인이 풀리고, 새 휴대폰에서 다시 등록해야 해요.",
                                  confirmLabel: "기기 초기화",
                                  tone: "danger",
                                }).then((ok) => { if (ok) onResetDevice(a); });
                              }}
                            >
                              기기 초기화
                            </Button>
                          ) : null}
                          {a.state === "ACTIVE" ? (
                            <Button
                              size="sm"
                              disabled={busy}
                              onClick={() => {
                                void confirm({
                                  title: `${a.name ?? a.login_id} 선생님의 비밀번호를 초기화할까요?`,
                                  message: "지금 쓰는 비밀번호와 로그인이 바로 무효가 되고, 30분 동안 쓸 수 있는 임시 비밀번호가 발급돼요. 패스키와 앱 기기 등록은 그대로예요. 본인 확인(패스키)을 한 번 더 해야 할 수 있어요.",
                                  confirmLabel: "비밀번호 초기화",
                                  tone: "danger",
                                }).then((ok) => { if (ok) onResetPassword(a); });
                              }}
                            >
                              비밀번호 초기화
                            </Button>
                          ) : null}
                          {a.state === "SUSPENDED" ? (
                            <Button size="sm" disabled={busy} onClick={() => onResume(a.user_id)}>
                              재개
                            </Button>
                          ) : null}
                          {a.state === "SUSPENDED" || a.state === "PENDING" ? (
                            <Button size="sm" disabled={busy} onClick={() => onDelete(a.user_id)} className="!border-danger !text-danger">
                              삭제
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                    {isEditing ? (
                      <tr className="bg-brand-row">
                        <td colSpan={5} className="px-4 pb-4">
                          <AccountContactCard userId={a.user_id} editable />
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
      {selected.length > 0 ? (
        // 목록이 길어도 화면 아래에 떠 있도록 카드 맨 끝에 sticky로 둔다. Card는 overflow-clip이라 스크롤 영역을 만들지 않는다.
        <div role="region" aria-label="선택한 계정 일괄 처리" className="sticky bottom-4 z-30 mx-4 mb-4 mt-2 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface px-4 py-2.5 shadow-xl">
          <span className="mr-auto text-[13px] font-semibold text-ink">{selected.length}개 선택</span>
          <Button size="sm" disabled={busy || activeIds.length === 0} onClick={() => run("suspend", activeIds)}>정지 {activeIds.length}</Button>
          <Button size="sm" disabled={busy || suspendedIds.length === 0} onClick={() => run("resume", suspendedIds)}>재개 {suspendedIds.length}</Button>
          <Button size="sm" disabled={busy || deletableIds.length === 0} onClick={() => run("delete", deletableIds)} className="!border-danger !text-danger">삭제 {deletableIds.length}</Button>
          <Button size="sm" disabled={busy} onClick={() => setPicked(new Set())}>선택 해제</Button>
        </div>
      ) : null}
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
