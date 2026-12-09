import { useState } from "react";
import { AccountFilterBar, type AccountFilterValue } from "@/components/ui/AccountFilterBar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ACCOUNT_STATE } from "@/lib/api/labels";
import type { DashboardAccount } from "@/lib/api/types";

/** 선택한 학교의 학교 관리자 계정. 활성화 코드는 발급·재발급 때 한 번만 보이므로 여기에는 없다. */
export function AccountTable({
  accounts,
  loading,
  busy,
  schoolSelected,
  onSuspend,
  onResume,
  onDelete,
  deleteError,
  onDeleteOpen,
  onReissue,
  filter,
  truncated,
  onFilter,
}: {
  accounts: DashboardAccount[];
  loading: boolean;
  busy: boolean;
  schoolSelected: boolean;
  onSuspend: (userId: string) => void;
  onResume: (userId: string) => void;
  onDelete: (userId: string) => Promise<"ok" | "reauth" | "error">;
  deleteError: string | null;
  onDeleteOpen: () => void;
  onReissue: (account: DashboardAccount) => void;
  filter: AccountFilterValue;
  truncated: boolean;
  onFilter: (next: AccountFilterValue) => void;
}) {
  const [deleting, setDeleting] = useState<DashboardAccount | null>(null);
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
        <div className="max-h-[520px] overflow-auto">
          <table className="w-full border-collapse whitespace-nowrap text-[13px]">
            <thead className="sticky top-0">
              <tr className="bg-th text-xs font-semibold text-muted">
                {["이름", "아이디", "상태", ""].map((h, i) => (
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
                  <tr key={a.user_id} className="border-t border-line-soft">
                    <th scope="row" className="px-4 py-3 text-left text-sm font-bold text-ink">
                      {a.name ?? "-"}
                    </th>
                    <td className="px-4 py-3 font-mono text-[13px] text-ink">{a.login_id}</td>
                    <td className="px-4 py-3">
                      <Badge tone={state.tone}>{state.label}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1.5">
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
                        <Button size="sm" disabled={busy} onClick={() => { onDeleteOpen(); setDeleting(a); }} className="!border-danger !text-danger">
                          삭제
                        </Button>
                      </div>
                    </td>
                  </tr>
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
          const r = await onDelete(deleting.user_id);
          if (r !== "error") setDeleting(null);
        }}
      >
        <p>
          <strong>{deleting?.name ?? deleting?.login_id}</strong> 학교 관리자 계정을 삭제해요. 삭제한 계정은 다시 살릴 수 없어요.
          이 계정으로 쓴 기록은 그대로 남아요. 삭제 전에 패스키 확인을 한 번 더 요구할 수 있어요.
        </p>
      </ConfirmDialog>
    </Card>
  );
}
