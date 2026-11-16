"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { useSchoolIam } from "@/hooks/useSchoolIam";
import { RoleEditor } from "./RoleEditor";
import { RoleList } from "./RoleList";
import { SchoolBadge } from "./SchoolBadge";

export function RolesView() {
  const s = useSchoolIam();
  const [selected, setSelected] = useState<string>("new");

  // 선택한 역할이 지워졌으면(다른 곳에서 삭제 등) 새 역할 화면으로 돌아간다.
  const role = s.roles.find((r) => r.id === selected) ?? null;
  const current = role ? role.id : "new";

  const select = (id: string) => {
    s.clearError();
    setSelected(id);
  };

  return (
    <>
      <PageHeader
        title="역할·권한"
        description="역할을 만들고 체크박스로 권한을 정해요. 만든 역할은 교직원 계정에 지정해요."
        aside={<SchoolBadge context={s.context} />}
      />
      <Notice>
        역할은 학교마다 하나의 목록을 같이 써요. 같은 학교의 모든 학교 관리자 계정이 같은 역할을 보고 고칠 수 있어요.
        기본 역할은 모든 학교에 처음부터 있고, 학교에서 고치거나 삭제할 수 있어요.
      </Notice>

      {s.status === "loading" ? (
        <p role="status" className="py-16 text-center text-sm text-muted">
          역할을 불러오는 중이에요…
        </p>
      ) : null}

      {s.status === "error" && s.loadError ? (
        <div className="space-y-3">
          <Notice tone="error" title={s.loadError.title}>{s.loadError.message}</Notice>
          <Button onClick={s.reload}>다시 시도</Button>
        </div>
      ) : null}

      {s.status === "ready" ? (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
          <RoleList
            roles={s.roles}
            selected={current}
            busy={s.busy}
            error={s.error}
            onSelect={select}
            onDelete={(target) => s.deleteRole(target.id)}
            onAddTemplate={async (key) => {
              const added = await s.addTemplateRole(key);
              if (added) setSelected(added.id);
            }}
          />
          <RoleEditor
            key={current}
            role={role}
            busy={s.busy}
            error={s.error}
            onSave={async (input) => {
              if (role) {
                await s.updateRole(role.id, input);
              } else {
                const created = await s.createRole(input);
                if (created) setSelected(created.id);
              }
            }}
            onDelete={async (target) => {
              if (await s.deleteRole(target.id)) setSelected("new");
            }}
          />
        </div>
      ) : null}
    </>
  );
}
