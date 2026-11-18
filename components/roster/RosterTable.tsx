import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import type { Preview } from "@/lib/roster/types";

export function RosterTable({ rows, issues }: Pick<Preview, "rows" | "issues">) {
  const flagged = new Set(issues.map((i) => i.slot.join("-")));
  return (
    <Card className="overflow-hidden">
      <CardHeader title="학생 명단" aside={`${rows.length}명`} />
      <div className="max-h-[420px] overflow-auto">
        <table className="w-full border-collapse text-[13px]">
          <thead className="sticky top-0">
            <tr className="bg-th text-xs font-semibold text-muted">
              {["학년", "반", "번호", "성명", "사진"].map((h) => (
                <th key={h} scope="col" className="px-4 py-2.5 text-left">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const bad = flagged.has(`${r.grade}-${r.classroom}-${r.number}`);
              return (
                <tr key={`${r.grade}-${r.classroom}-${r.number}`} className={`border-t border-line-soft ${bad ? "bg-danger-row" : ""}`}>
                  <td className="px-4 py-2.5 text-ink-2">{r.grade}</td>
                  <td className="px-4 py-2.5 text-ink-2">{r.classroom}</td>
                  <td className="px-4 py-2.5 font-bold text-ink">{r.number}</td>
                  <td className="px-4 py-2.5 text-ink">{r.name}</td>
                  <td className="px-4 py-2.5">
                    {bad ? (
                      <Badge tone="danger">불일치</Badge>
                    ) : r.has_photo ? (
                      <Badge tone="brand">사진 있음</Badge>
                    ) : (
                      <Badge tone="neutral">사진 없음</Badge>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
