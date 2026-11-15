import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { formatKst } from "@/lib/platform/format";
import type { AdminAccount, AdminAccountStatus } from "@/lib/platform/types";

const STATUS: Record<AdminAccountStatus, { label: string; tone: "warn" | "brand" }> = {
  PENDING: { label: "활성화 대기", tone: "warn" },
  ACTIVE: { label: "사용 중", tone: "brand" },
};

/** 발급 내역. 활성화 코드는 발급 때 한 번만 보이므로 여기에는 없다. */
export function AccountTable({ accounts }: { accounts: AdminAccount[] }) {
  return (
    <Card className="overflow-hidden">
      <CardHeader title="발급 내역" aside={`${accounts.length}개`} />
      {accounts.length === 0 ? (
        <p className="border-t border-line-soft px-4 py-8 text-center text-[13px] text-muted">
          아직 발급한 계정이 없어요.
        </p>
      ) : (
        <div className="max-h-[520px] overflow-auto">
          <table className="w-full border-collapse whitespace-nowrap text-[13px]">
            <thead className="sticky top-0">
              <tr className="bg-th text-xs font-semibold text-muted">
                {["학교", "아이디", "상태", "발급 시각"].map((h) => (
                  <th key={h} scope="col" className="px-4 py-2.5 text-left">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {accounts.map((a) => (
                <tr key={a.login_id} className="border-t border-line-soft">
                  <th scope="row" className="px-4 py-3 text-left">
                    <span className="block text-sm font-bold text-ink">{a.school.name}</span>
                    <span className="block font-mono text-xs font-normal text-muted">{a.school.code}</span>
                  </th>
                  <td className="px-4 py-3 font-mono text-[13px] text-ink">{a.login_id}</td>
                  <td className="px-4 py-3">
                    <Badge tone={STATUS[a.status].tone}>{STATUS[a.status].label}</Badge>
                  </td>
                  <td className="px-4 py-3 text-muted">{formatKst(a.issued_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
