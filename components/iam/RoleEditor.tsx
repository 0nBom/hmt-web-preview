"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { TextField } from "@/components/ui/TextField";
import { Toggle } from "@/components/ui/Toggle";
import type { StaffPermission, StaffRole, StaffRoleInput, StaffStudentScope } from "@/lib/api/types";
import type { DescribedError } from "@/lib/school/errors";

const NAME_MAX = 80;
const MAX_PERMISSIONS = 7;
type ClassRow = { grade: string; class_no: string };

const validClass = (r: ClassRow) =>
  /^[1-6]$/.test(r.grade) && (r.class_no === "" || (/^\d{1,2}$/.test(r.class_no) && Number(r.class_no) >= 1 && Number(r.class_no) <= 50));

/**
 * 역할 만들기·수정. `role`이 없으면 새 역할이다. 권한은 서버가 정한 목록에서 고르고,
 * 학급별 권한(scope_type=student_classes)이 있으면 학년도와 학생 범위를 함께 정한다.
 * 부모가 role.id(또는 "new")를 key로 줘서 다른 역할을 고르면 입력이 초기화된다.
 */
export function RoleEditor({
  role,
  catalog,
  academicYear,
  busy,
  error,
  onSave,
}: {
  role: StaffRole | null;
  catalog: StaffPermission[];
  /** 서버가 알려 주는 현재 학년도(새 역할의 기본값) */
  academicYear: number;
  busy: boolean;
  error: DescribedError | null;
  onSave: (input: StaffRoleInput) => void;
}) {
  const [name, setName] = useState(role?.name ?? "");
  const [permissions, setPermissions] = useState<string[]>(role?.permissions ?? []);
  const [active, setActive] = useState(role?.active ?? true);
  const [year, setYear] = useState(String(role?.scope?.academic_year ?? academicYear));
  const [allClasses, setAllClasses] = useState(role?.scope?.all_classes ?? false);
  const [classes, setClasses] = useState<ClassRow[]>(
    (role?.scope?.classes ?? []).map((c) => ({ grade: String(c.grade), class_no: c.class_no ? String(c.class_no) : "" })),
  );
  const [touched, setTouched] = useState(false);

  const needsScope = catalog.some((p) => permissions.includes(p.permission) && p.scope_type === "student_classes");
  const yearOk = /^\d{4}$/.test(year);
  const classesOk = classes.every(validClass);
  const scopeOk = !needsScope || (yearOk && (allClasses || (classes.length > 0 && classesOk)));
  const nameError = touched && name.trim().length === 0 ? "역할 이름을 입력해 주세요." : undefined;
  const permError = touched && permissions.length === 0 ? "권한을 하나 이상 골라 주세요." : undefined;

  const toggle = (id: string) =>
    setPermissions((list) => (list.includes(id) ? list.filter((p) => p !== id) : list.length >= MAX_PERMISSIONS ? list : [...list, id]));

  const scope = (): StaffStudentScope => ({
    academic_year: Number(year),
    all_classes: allClasses,
    classes: allClasses ? [] : classes.map((c) => ({ grade: Number(c.grade), ...(c.class_no ? { class_no: Number(c.class_no) } : {}) })),
  });

  return (
    <Card className="p-[18px]">
      <h2 className="text-base font-bold text-ink">{role ? role.name : "새 역할 만들기"}</h2>
      <p className="mt-0.5 text-xs text-muted">
        {role
          ? `${role.assigned_count === null ? "" : `${role.assigned_count}명에게 지정돼 있어요 · `}서버에는 역할 삭제가 없어서, 쓰지 않으려면 "사용 안 함"으로 바꿔요.`
          : "이름을 정하고 권한을 체크해요. 만든 뒤 교직원 계정에 지정할 수 있어요."}
      </p>

      <form
        noValidate
        className="mt-4 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          setTouched(true);
          if (!name.trim() || permissions.length === 0 || !scopeOk || busy) return;
          onSave({ name: name.trim(), permissions, active, ...(needsScope ? { scope: scope() } : {}) });
        }}
      >
        <TextField
          id="role-name"
          label="역할 이름"
          value={name}
          maxLength={NAME_MAX}
          onChange={(e) => setName(e.target.value)}
          error={nameError}
          disabled={busy}
          autoComplete="off"
          placeholder="예: 진로 상담 교사"
        />

        <fieldset aria-describedby={permError ? "role-perm-error" : undefined}>
          <legend className="mb-1.5 flex w-full items-baseline justify-between text-[13px] font-semibold text-ink">
            권한
            <span className="text-xs font-normal text-muted" aria-live="polite">
              {permissions.length}/{MAX_PERMISSIONS}개
            </span>
          </legend>
          <ul className={`rounded-[12px] border p-1.5 ${permError ? "border-danger" : "border-line"}`}>
            {catalog.map((p) => {
              const on = permissions.includes(p.permission);
              return (
                <li key={p.permission}>
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-2 hover:bg-canvas">
                    <input
                      type="checkbox"
                      className="mt-0.5 size-4 shrink-0 accent-brand"
                      checked={on}
                      disabled={busy || (!on && permissions.length >= MAX_PERMISSIONS)}
                      onChange={() => toggle(p.permission)}
                    />
                    <span className="min-w-0 text-[13px] text-ink">
                      <span className="font-semibold">{p.label}</span>
                      {p.scope_type === "student_classes" ? <span className="ml-1.5 text-xs text-muted">학급별</span> : null}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          {permError ? <p id="role-perm-error" className="mt-1 text-xs text-danger">{permError}</p> : null}
        </fieldset>

        {needsScope ? (
          <fieldset className="rounded-[12px] border border-line px-3.5 py-3">
            <legend className="px-1 text-[13px] font-semibold text-ink">학급별 권한의 범위</legend>
            <div className="max-w-[160px]">
              <TextField
                id="role-year"
                label="학년도"
                inputMode="numeric"
                maxLength={4}
                value={year}
                disabled={busy}
                onChange={(e) => setYear(e.target.value)}
                error={touched && !yearOk ? "4자리 숫자" : undefined}
              />
            </div>
            <label className="mt-3 flex items-center gap-2 text-[13px] text-ink">
              <input type="checkbox" className="size-4 accent-brand" checked={allClasses} disabled={busy} onChange={(e) => setAllClasses(e.target.checked)} />
              모든 학급
            </label>
            {!allClasses ? (
              <div className="mt-3">
                <p className="mb-2 text-xs text-muted">볼 수 있는 학년·반이에요. 반을 비우면 그 학년 전체예요.</p>
                <ul className="space-y-2">
                  {classes.map((c, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <input
                        aria-label={`범위 ${i + 1} 학년`}
                        inputMode="numeric"
                        maxLength={1}
                        placeholder="학년"
                        value={c.grade}
                        disabled={busy}
                        onChange={(e) => setClasses((l) => l.map((x, j) => (j === i ? { ...x, grade: e.target.value } : x)))}
                        className="h-9 w-16 rounded-[9px] border border-line bg-surface px-2.5 text-[13px] focus-visible:outline-2 focus-visible:outline-brand"
                      />
                      <input
                        aria-label={`범위 ${i + 1} 반`}
                        inputMode="numeric"
                        maxLength={2}
                        placeholder="반(선택)"
                        value={c.class_no}
                        disabled={busy}
                        onChange={(e) => setClasses((l) => l.map((x, j) => (j === i ? { ...x, class_no: e.target.value } : x)))}
                        className="h-9 w-24 rounded-[9px] border border-line bg-surface px-2.5 text-[13px] focus-visible:outline-2 focus-visible:outline-brand"
                      />
                      <Button size="sm" disabled={busy} onClick={() => setClasses((l) => l.filter((_, j) => j !== i))}>삭제</Button>
                    </li>
                  ))}
                </ul>
                <Button size="sm" className="mt-2" disabled={busy || classes.length >= 300} onClick={() => setClasses((l) => [...l, { grade: "", class_no: "" }])}>
                  범위 추가
                </Button>
                {touched && (classes.length === 0 || !classesOk) ? (
                  <p role="alert" className="mt-1 text-xs text-danger">모든 학급을 고르거나, 학년(1~6)·반(1~50)을 하나 이상 입력해 주세요.</p>
                ) : null}
              </div>
            ) : null}
          </fieldset>
        ) : null}

        {role ? (
          <div className="flex items-center justify-between gap-3 rounded-[12px] bg-canvas px-3.5 py-3">
            <span className="text-[13px] text-ink">
              <b className="font-semibold">사용</b>
              <span className="block text-xs text-muted">끄면 새 계정에 지정할 수 없어요. 이미 지정된 계정은 그대로예요.</span>
            </span>
            <Toggle checked={active} onChange={setActive} label="역할 사용" />
          </div>
        ) : null}

        {error ? <Notice tone="error" title={error.title}>{error.message}</Notice> : null}

        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? "저장하는 중…" : role ? "변경 저장" : "역할 만들기"}
        </Button>
      </form>
    </Card>
  );
}
