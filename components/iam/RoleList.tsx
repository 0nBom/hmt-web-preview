import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import type { DescribedError } from "@/lib/school/errors";
import { ROLE_TEMPLATES } from "@/lib/school/roleTemplates";
import type { Role } from "@/lib/school/types";

/** 학교의 역할 목록. 지운 기본 역할은 아래에서 다시 가져올 수 있다. */
export function RoleList({
  roles,
  selected,
  busy,
  error,
  onSelect,
  onAddTemplate,
  onDelete,
}: {
  roles: Role[];
  /** 선택한 역할 id, 새 역할이면 "new" */
  selected: string;
  busy: boolean;
  /** 마지막 변경 요청의 오류. 목록에서 삭제가 실패했을 때 그 줄에 보여 준다. */
  error: DescribedError | null;
  onSelect: (id: string) => void;
  onAddTemplate: (key: string) => void;
  /** 삭제에 성공하면 true */
  onDelete: (role: Role) => Promise<boolean>;
}) {
  // 삭제 확인 중인 줄과, 방금 삭제에 실패한 줄
  const [confirming, setConfirming] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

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
            const inUse = r.member_count > 0;
            const isConfirming = confirming === r.id;
            return (
              <li key={r.id} className="border-t border-line-soft">
                {isConfirming ? (
                  <div className="flex flex-wrap items-center gap-2 bg-danger-row px-4 py-3">
                    <span className="min-w-0 flex-1 text-[13px] text-danger">
                      <b className="font-bold">{r.name}</b> 역할을 삭제할까요?
                    </span>
                    <Button
                      size="sm"
                      disabled={busy}
                      className="border-danger text-danger hover:bg-danger-soft"
                      onClick={async () => {
                        setConfirming(null);
                        setFailed((await onDelete(r)) ? null : r.id);
                      }}
                    >
                      삭제
                    </Button>
                    <Button size="sm" disabled={busy} onClick={() => setConfirming(null)}>
                      취소
                    </Button>
                  </div>
                ) : (
                  <div className={`flex items-stretch ${active ? "bg-brand-row" : "hover:bg-canvas"}`}>
                    <button
                      type="button"
                      onClick={() => onSelect(r.id)}
                      aria-pressed={active}
                      className="flex min-w-0 flex-1 items-start gap-3 px-4 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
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
                    <span className="group relative my-2 mr-2 flex shrink-0">
                      {/* 지정된 역할은 disabled 대신 aria-disabled로 둬서 마우스 올림·키보드 포커스 모두에서 이유를 보여 준다. */}
                      <button
                        type="button"
                        disabled={busy}
                        aria-disabled={inUse || undefined}
                        aria-label={`${r.name} 삭제`}
                        aria-describedby={inUse ? `role-delete-tip-${r.id}` : undefined}
                        onClick={() => {
                          if (inUse) return;
                          setFailed(null);
                          setConfirming(r.id);
                        }}
                        className={`inline-flex w-9 items-center justify-center rounded-[9px] text-muted focus-visible:outline-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-40 ${
                          inUse
                            ? "cursor-not-allowed opacity-40"
                            : "hover:bg-danger-soft hover:text-danger disabled:hover:bg-transparent disabled:hover:text-muted"
                        }`}
                      >
                        <Trash2 aria-hidden className="size-4" />
                      </button>
                      {inUse ? (
                        <span
                          id={`role-delete-tip-${r.id}`}
                          role="tooltip"
                          className="pointer-events-none absolute right-full top-1/2 z-20 mr-2 w-max max-w-[220px] -translate-y-1/2 rounded-[16px] rounded-tr-[4px] border border-[#e0aaa0] bg-[#c9604f] px-4 py-2 text-[13px] font-semibold leading-[18px] text-white opacity-0 shadow-[0_4px_14px_rgba(201,96,79,0.28)] transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100"
                        >
                          교직원 {r.member_count}명에게 지정돼 있어 삭제할 수 없어요
                        </span>
                      ) : null}
                    </span>
                  </div>
                )}
                {failed === r.id && error ? (
                  <div className="px-4 pb-3">
                    <Notice tone="error" title={error.title}>{error.message}</Notice>
                  </div>
                ) : null}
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
