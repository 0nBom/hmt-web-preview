import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ROLE_TEMPLATES } from "@/lib/school/roleTemplates";
import type { Role } from "@/lib/school/types";

/** 학교의 역할 목록. 지운 기본 역할은 아래에서 다시 가져올 수 있다. */
export function RoleList({
  roles,
  selected,
  busy,
  onSelect,
  onAddTemplate,
}: {
  roles: Role[];
  /** 선택한 역할 id, 새 역할이면 "new" */
  selected: string;
  busy: boolean;
  onSelect: (id: string) => void;
  onAddTemplate: (key: string) => void;
}) {
  const present = new Set(roles.map((r) => r.template_key));
  const missing = ROLE_TEMPLATES.filter((t) => !present.has(t.key));

  return (
    <div className="flex flex-col gap-5">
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
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand ${active ? "bg-brand-row" : "hover:bg-canvas"}`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-bold text-ink">{r.name}</span>
                      {r.template_key ? <Badge tone="neutral">기본</Badge> : null}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted">
                      권한 {r.permissions.length}개 · {r.member_count}명
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
          {roles.length === 0 ? (
            <li className="border-t border-line-soft px-4 py-6 text-center text-[13px] text-muted">
              역할이 없어요. 새 역할을 만들거나 기본 역할을 가져오세요.
            </li>
          ) : null}
        </ul>
      </Card>

      {missing.length > 0 ? (
        <Card className="p-4">
          <h2 className="text-sm font-bold text-ink">기본 역할 다시 추가</h2>
          <p className="mt-0.5 text-xs text-muted">
            모든 학교에 처음부터 제공되는 기본 역할이에요. 삭제했다면 여기서 다시 가져올 수 있어요.
          </p>
          <ul className="mt-3 space-y-2">
            {missing.map((t) => (
              <li key={t.key} className="flex items-center justify-between gap-2 rounded-[10px] bg-canvas px-3 py-2">
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-semibold text-ink">{t.name}</span>
                  <span className="block text-xs text-muted">권한 {t.permissions.length}개</span>
                </span>
                <Button size="sm" disabled={busy} onClick={() => onAddTemplate(t.key)}>
                  추가
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
