import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { StaffRole } from "@/lib/api/types";

/** 학교의 역할 목록. 서버에는 역할 삭제가 없어서, 쓰지 않는 역할은 편집 화면에서 "사용 안 함"으로 바꾼다. */
export function RoleList({
  roles,
  selected,
  onSelect,
}: {
  roles: StaffRole[];
  /** 선택한 역할 id, 새 역할이면 "new" */
  selected: string;
  onSelect: (id: string) => void;
}) {
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-2.5">
        <h2 className="text-base font-semibold text-ink">
          역할 <span className="ml-1 text-[13px] font-normal text-muted">{roles.length}개</span>
        </h2>
        <Button size="sm" variant={selected === "new" ? "primary" : "outline"} onClick={() => onSelect("new")}>
          <Plus aria-hidden className="mr-1 size-3.5" />새 역할
        </Button>
      </div>
      <ul>
        {roles.map((r) => {
          const active = r.id === selected;
          return (
            <li key={r.id} className="border-t border-line-soft">
              <button
                type="button"
                onClick={() => onSelect(r.id)}
                aria-pressed={active}
                className={`flex w-full min-w-0 items-start gap-3 px-4 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand ${
                  active ? "bg-brand-row" : "hover:bg-canvas"
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-bold text-ink">{r.name}</span>
                    {!r.active ? <Badge tone="neutral">사용 안 함</Badge> : null}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted">
                    권한 {r.permissions.length}개{r.assigned_count === null ? "" : ` · ${r.assigned_count}명`}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
        {roles.length === 0 ? (
          <li className="border-t border-line-soft px-4 py-6 text-center text-[13px] text-muted">
            아직 역할이 없어요. 새 역할을 만들어 주세요.
          </li>
        ) : null}
      </ul>
    </Card>
  );
}
