"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { useStaffRoles } from "@/hooks/useStaffRoles";
import { RoleEditor } from "./RoleEditor";
import { RoleList } from "./RoleList";
import { SchoolBadge } from "./SchoolBadge";

export function RolesView() {
  const s = useStaffRoles();
  const [selected, setSelected] = useState<string>("new");

  // 선택한 역할이 목록에서 사라졌으면 새 역할 화면으로 돌아간다.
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
        description="역할을 만들고 서버가 정한 권한 목록에서 체크해요. 만든 역할은 교직원 계정에 지정해요."
        aside={<SchoolBadge context={s.context} />}
      />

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

      {s.status === "ready" && s.catalog && !s.catalog.enabled ? (
        <Notice tone="warn" title="지금은 역할·권한을 쓸 수 없어요">서버에서 이 기능이 꺼져 있어요. 학교 관리자에게 문의해 주세요.</Notice>
      ) : null}

      {s.status === "ready" && s.catalog ? (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
          <RoleList roles={s.roles} selected={current} onSelect={select} />
          <RoleEditor
            key={`${current}:${role?.version ?? 0}`}
            role={role}
            catalog={s.catalog.permissions}
            academicYear={s.catalog.academic_year}
            busy={s.busy}
            error={s.error}
            onSave={async (input) => {
              const saved = await s.save(role, input);
              if (saved && !role) setSelected(saved.id);
            }}
          />
        </div>
      ) : null}
    </>
  );
}
