import { Badge } from "@/components/ui/Badge";
import type { SchoolContext } from "@/lib/school/types";

/** 지금 일하는 학교와 로그인한 학교 관리자 계정. 역할·교직원은 이 학교에 속한다. */
export function SchoolBadge({ context }: { context: SchoolContext | null }) {
  if (!context) return null;
  return (
    <div className="text-right">
      <Badge tone="brand">{context.school.name}</Badge>
      <p className="mt-1 text-[11px] text-muted">
        로그인 <span className="font-mono">{context.admin_login_id}</span>
      </p>
    </div>
  );
}
