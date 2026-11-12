import { Card, CardHeader } from "@/components/ui/Card";
import { ISSUE_TEXT, slotLabel } from "@/lib/roster/format";
import type { Preview } from "@/lib/roster/types";

/** `NOT_IN_PDF`는 rows에 없을 수 있어서 불일치는 rows가 아니라 issues를 직접 보여 준다. */
export function IssueList({ issues }: { issues: Preview["issues"] }) {
  if (issues.length === 0) return null;
  return (
    <Card className="border-danger">
      <CardHeader title={`불일치 ${issues.length}건`} aside="직접 확인이 필요해요" />
      <ul>
        {issues.map((issue, i) => (
          <li key={`${issue.slot.join("-")}-${issue.code}-${i}`} className="border-t border-line-soft bg-danger-row px-4 py-3">
            <p className="text-sm font-bold text-danger">
              {slotLabel(issue.slot)} · {ISSUE_TEXT[issue.code].title}
            </p>
            <p className="mt-0.5 text-xs leading-[18px] text-ink-2">{ISSUE_TEXT[issue.code].help}</p>
          </li>
        ))}
      </ul>
    </Card>
  );
}
