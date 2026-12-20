"use client";

import { Fragment, useState } from "react";
import { AccountFilterBar, type AccountFilterValue } from "@/components/ui/AccountFilterBar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { AccountContactCard } from "@/components/iam/AccountContactCard";
import { ACCOUNT_STATE } from "@/lib/api/labels";
import type { DashboardAccount } from "@/lib/api/types";

/** 발급 출처 표시. 교육청이 최초로 발급한 관리자와 학교가 위임해 추가한 관리자를 구분한다. */
const ORIGIN_LABEL: Record<string, string> = { EDUCATION_OFFICE: "교육청 발급", SCHOOL: "학교 위임" };

/** 선택한 학교의 학교 관리자 계정. 활성화 코드는 발급·재발급 때 한 번만 보이므로 여기에는 없다. */
export function AccountTable({
  accounts,
  loading,
  busy,
  schoolSelected,
  schoolId,
  onSuspend,
  onResume,
  onDelete,
  onReissue,
  onResetPassword,
  filter,
  truncated,
  onFilter,
}: {
  accounts: DashboardAccount[];
  loading: boolean;
  busy: boolean;
  schoolSelected: boolean;
  /** 고른 학교(계정 상세 조회용) */
  schoolId?: string | null;
  onSuspend: (userId: string) => void;
  onResume: (userId: string) => void;
  /** 정지된 계정을 삭제한다 */
  onDelete: (userId: string) => void;
  onReissue: (account: DashboardAccount) => void;
  /** 활성 학교 관리자의 비밀번호를 초기화하고 임시 비밀번호를 발급한다 */
  onResetPassword: (account: DashboardAccount) => void;
  filter: AccountFilterValue;
  truncated: boolean;
  onFilter: (next: AccountFilterValue) => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <Card className="overflow-hidden">
      <CardHeader title="학교 관리자 계정" aside={schoolSelected ? `${accounts.length}개` : undefined} />
      {schoolSelected ? <AccountFilterBar key={`${filter.q}|${filter.state}`} value={filter} disabled={busy} onApply={onFilter} /> : null}
      {truncated ? (
        <p role="status" className="border-t border-line-soft bg-warn-soft px-4 py-2 text-xs text-warn-ink">
          계정이 너무 많아 일부만 보여요. 아이디 검색이나 상태로 좁혀 주세요.
        </p>
      ) : null}
      {!schoolSelected ? (
        <p className="border-t border-line-soft px-4 py-8 text-center text-[13px] text-muted">
          학교를 고르면 그 학교의 학교 관리자 계정이 보여요.
        </p>
      ) : loading ? (
        <p role="status" className="border-t border-line-soft px-4 py-8 text-center text-[13px] text-muted">
          계정을 불러오는 중이에요…
        </p>
      ) : accounts.length === 0 ? (
        <p className="border-t border-line-soft px-4 py-8 text-center text-[13px] text-muted">
          조건에 맞는 계정이 없어요.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse whitespace-nowrap text-[13px]">
            <thead>
              <tr className="bg-th text-xs font-semibold text-muted">
                {["이름", "아이디", "발급 출처", "상태", ""].map((h, i) => (
                  <th key={i} scope="col" className="px-4 py-2.5 text-left">
                    {h || <span className="sr-only">관리</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {accounts.map((a) => {
                const state = ACCOUNT_STATE[a.state];
                return (
                  <Fragment key={a.user_id}>
                  <tr className="border-t border-line-soft">
                    <th scope="row" className="px-4 py-3 text-left text-sm font-bold text-ink">
                      {a.name ?? "-"}
                    </th>
                    <td className="px-4 py-3 font-mono text-[13px] text-ink">{a.login_id}</td>
                    <td className="px-4 py-3 text-ink-2">{ORIGIN_LABEL[a.admin_origin ?? ""] ?? "-"}</td>
                    <td className="px-4 py-3">
                      <Badge tone={state.tone}>{state.label}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1.5">
                        {schoolId ? <Button size="sm" aria-expanded={openId === a.user_id} onClick={() => setOpenId(openId === a.user_id ? null : a.user_id)}>{openId === a.user_id ? "상세 닫기" : "상세"}</Button> : null}
                        {a.state === "PENDING" ? (
                          <Button size="sm" disabled={busy} onClick={() => onReissue(a)}>
                            코드 재발급
                          </Button>
                        ) : null}
                        {a.state === "ACTIVE" ? (
                          <Button size="sm" disabled={busy} onClick={() => onResetPassword(a)}>
                            비밀번호 초기화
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
                        {a.state === "SUSPENDED" || a.state === "PENDING" ? (
                          <Button size="sm" disabled={busy} onClick={() => onDelete(a.user_id)} className="!border-danger !text-danger">
                            삭제
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                  {openId === a.user_id && schoolId ? (
                    <tr className="bg-brand-row"><td colSpan={5} className="px-4 pb-4"><AccountContactCard userId={a.user_id} schoolId={schoolId} /></td></tr>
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
