"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toggle } from "@/components/ui/Toggle";
import { useRolePolicies } from "@/hooks/useRolePolicies";
import { describeError } from "@/lib/api/errors";
import { CRISIS_ALERT_MODE_LABEL, RECORD_SCOPE_LABEL, SCHOOL_ROLE_LABEL } from "@/lib/api/labels";
import type { CrisisAlertMode, RolePolicy, StudentRecordScope } from "@/lib/api/types";
import { LoadingBlock } from "@/components/ui/Skeleton";

const ORDER = ["STAFF", "HOMEROOM", "SUPPORT_COORDINATOR", "SCHOOL_ADMIN"] as const;
const HELP: Record<(typeof ORDER)[number], string> = {
  STAFF: "담당 업무가 없는 교직원이에요.",
  HOMEROOM: "담임으로 정해진 교직원이에요.",
  SUPPORT_COORDINATOR: "학맞통 담당자로 정해진 교직원이에요.",
  SCHOOL_ADMIN: "학교 관리자(운영 담당 교사)예요. 바꾸면 내 권한도 달라질 수 있어요.",
};

/** 학교 관리자가 직무 구분(일반·담임·학맞통 담당자·학교 관리자)별 권한을 정하는 화면. */
export function RolePermissionsView({ embedded = false }: { embedded?: boolean } = {}) {
  const s = useRolePolicies();
  const sorted = [...s.policies].sort((a, b) => ORDER.indexOf(a.school_role) - ORDER.indexOf(b.school_role));
  return (
    <>
      <PageHeader section={embedded} id={embedded ? "permissions" : undefined} title="직무별 권한" description="직무 구분마다 학생 기록 열람 범위, 관찰 기록 작성, 사례회의 소집, 위기 알림을 정해요. 바꾸면 그 직무의 모든 교직원에게 적용돼요." />
      {s.query.isPending ? <LoadingBlock label="권한을 불러오는 중이에요" variant="form" /> : null}
      {s.query.isError ? (
        <div className="space-y-3">
          <Notice tone="error" title={describeError(s.query.error).title}>{describeError(s.query.error).message}</Notice>
          <Button onClick={() => void s.query.refetch()}>다시 시도</Button>
        </div>
      ) : null}
      {s.query.isSuccess ? (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {sorted.map((p) => (
            <RoleCard
              key={`${p.school_role}:${p.version}`}
              policy={p}
              busy={s.busyRole === p.school_role}
              disabled={s.busyRole !== null}
              saved={s.savedRole === p.school_role}
              error={s.error?.role === p.school_role ? s.error.error : null}
              onSave={(next) => s.save(p.school_role, { ...next, version: p.version })}
              onReload={() => void s.query.refetch()}
            />
          ))}
        </div>
      ) : null}
    </>
  );
}

type Draft = { student_record_scope: StudentRecordScope; can_write_observations: boolean; can_convene_meetings: boolean; crisis_alert_mode: CrisisAlertMode };

function RoleCard({ policy, busy, disabled, saved, error, onSave, onReload }: {
  policy: RolePolicy; busy: boolean; disabled: boolean; saved: boolean;
  error: { title: string; message: string } | null; onSave: (d: Draft) => void; onReload: () => void;
}) {
  const [d, setD] = useState<Draft>({
    student_record_scope: policy.student_record_scope,
    can_write_observations: policy.can_write_observations,
    can_convene_meetings: policy.can_convene_meetings,
    crisis_alert_mode: policy.crisis_alert_mode,
  });
  const dirty = (Object.keys(d) as (keyof Draft)[]).some((k) => d[k] !== policy[k]);
  const name = SCHOOL_ROLE_LABEL[policy.school_role];
  const id = policy.school_role;
  return (
    <Card>
      <CardHeader title={name} aside={saved ? "저장했어요" : undefined} />
      <div className="space-y-4 px-[18px] pb-[18px]">
        <p className="text-xs text-muted">{HELP[policy.school_role]}</p>
        {error ? (
          <Notice tone="error" title={error.title}>
            {error.message}
            {error.title.includes("다른 곳") ? <button type="button" onClick={onReload} className="ml-2 font-semibold underline">새로 불러오기</button> : null}
          </Notice>
        ) : null}
        <label className="block text-[13px] font-semibold text-ink" htmlFor={`${id}-scope`}>학생 기록 열람 범위</label>
        <select id={`${id}-scope`} value={d.student_record_scope} disabled={disabled} onChange={(e) => setD({ ...d, student_record_scope: e.target.value as StudentRecordScope })} className="h-10 w-full rounded-[10px] border border-line bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand">
          {(Object.keys(RECORD_SCOPE_LABEL) as StudentRecordScope[]).map((k) => <option key={k} value={k}>{RECORD_SCOPE_LABEL[k]}</option>)}
        </select>
        <ul className="space-y-3 text-sm text-ink">
          <li className="flex items-center justify-between gap-3"><span>관찰 기록 작성</span><Toggle checked={d.can_write_observations} onChange={(v) => !disabled && setD({ ...d, can_write_observations: v })} label={`${name} 관찰 기록 작성`} /></li>
          <li className="flex items-center justify-between gap-3"><span>사례회의 소집</span><Toggle checked={d.can_convene_meetings} onChange={(v) => !disabled && setD({ ...d, can_convene_meetings: v })} label={`${name} 사례회의 소집`} /></li>
        </ul>
        <label className="block text-[13px] font-semibold text-ink" htmlFor={`${id}-crisis`}>위기 알림</label>
        <select id={`${id}-crisis`} value={d.crisis_alert_mode} disabled={disabled} onChange={(e) => setD({ ...d, crisis_alert_mode: e.target.value as CrisisAlertMode })} className="h-10 w-full rounded-[10px] border border-line bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand">
          {(Object.keys(CRISIS_ALERT_MODE_LABEL) as CrisisAlertMode[]).map((k) => <option key={k} value={k}>{CRISIS_ALERT_MODE_LABEL[k]}</option>)}
        </select>
        <div className="flex gap-2">
          <Button variant="primary" disabled={disabled || !dirty} onClick={() => onSave(d)}>{busy ? "저장 중…" : "저장"}</Button>
          <Button disabled={disabled || !dirty} onClick={() => setD({ student_record_scope: policy.student_record_scope, can_write_observations: policy.can_write_observations, can_convene_meetings: policy.can_convene_meetings, crisis_alert_mode: policy.crisis_alert_mode })}>되돌리기</Button>
        </div>
      </div>
    </Card>
  );
}
