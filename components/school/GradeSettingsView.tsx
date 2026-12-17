"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { useGradeSettings } from "@/hooks/useGradeSettings";
import { describeError } from "@/lib/api/errors";
import type { SchoolGradeSetting } from "@/lib/api/types";
import { ToastOnChange } from "@/components/ui/ToastOnChange";
import { LoadingBlock } from "@/components/ui/Skeleton";

const HEX = /^#[0-9a-fA-F]{6}$/;
/** 자주 쓰는 학년 색(앱 기본: 1 파랑·2 초록·3 연두). */
const PRESETS = ["#2A73B8", "#167A65", "#CFE77A", "#B83226", "#E8A23A", "#6B4FA0", "#1F2A28", "#8A9997"];

export function GradeSettingsView({ embedded = false }: { embedded?: boolean } = {}) {
  const s = useGradeSettings();
  return (
    <>
      <PageHeader section={embedded} id={embedded ? "grade-colors" : undefined} title="학년별 색상 설정" description="학년마다 체육복·명찰 색을 정해요. 교직원이 관찰 기록에서 학생을 찾을 때 이 색으로 학년을 구분해요. 학년별 색이 따로 없다면 임의의 색상으로 지정해 주세요." />
      {s.query.isPending ? <LoadingBlock label="설정을 불러오는 중이에요" variant="form" /> : null}
      {s.query.isError ? (
        <div className="space-y-3">
          <Notice tone="error" title={describeError(s.query.error).title}>{describeError(s.query.error).message}</Notice>
          <Button onClick={() => void s.query.refetch()}>다시 시도</Button>
        </div>
      ) : null}
      {s.query.isSuccess ? (
        <div className="space-y-3">
          <ToastOnChange tone="error" value={s.saveError} />
          <Card>
            <CardHeader title="학년별 색" aside="색은 #RRGGBB 형식이에요" />
            <ul className="divide-y divide-line-soft">
              {s.grades.map((g) => (
                <GradeRow key={`${g.grade}:${g.uniform_color}`} setting={g} busy={s.busyGrade === g.grade} disabled={s.busyGrade !== null} saved={s.savedGrade === g.grade} onSave={(c) => s.save(g.grade, c)} />
              ))}
            </ul>
          </Card>
        </div>
      ) : null}
    </>
  );
}

function GradeRow({ setting, busy, disabled, saved, onSave }: { setting: SchoolGradeSetting; busy: boolean; disabled: boolean; saved: boolean; onSave: (c: string | null) => void }) {
  const [hex, setHex] = useState(setting.uniform_color ?? "");
  const valid = HEX.test(hex);
  const dirty = hex.toUpperCase() !== (setting.uniform_color ?? "");
  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3">
      <span aria-hidden className="size-9 shrink-0 rounded-full border border-line" style={{ backgroundColor: valid ? hex : setting.uniform_color ?? "transparent" }} />
      <span className="w-16 text-sm font-semibold text-ink">{setting.grade}학년</span>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={`${setting.grade}학년 색 고르기`}>
        {PRESETS.map((c) => (
          <button key={c} type="button" aria-label={c} aria-pressed={hex.toUpperCase() === c} onClick={() => setHex(c)} className={`size-6 rounded-full border ${hex.toUpperCase() === c ? "ring-2 ring-brand ring-offset-1" : "border-line"}`} style={{ backgroundColor: c }} />
        ))}
        <input type="color" aria-label={`${setting.grade}학년 직접 고르기`} value={valid ? hex : "#2A73B8"} onChange={(e) => setHex(e.target.value.toUpperCase())} className="size-6 cursor-pointer rounded-full border border-line bg-transparent p-0" />
      </div>
      <input value={hex} onChange={(e) => setHex(e.target.value.trim())} placeholder="#RRGGBB" maxLength={7} aria-label={`${setting.grade}학년 색 코드`} aria-invalid={hex !== "" && !valid} className="h-9 w-28 rounded-lg border border-line px-2.5 text-sm uppercase text-ink focus-visible:outline-2 focus-visible:outline-brand" />
      <div className="ml-auto flex items-center gap-2">
        {saved ? <span role="status" className="text-xs font-semibold text-brand">저장했어요</span> : null}
        <Button size="sm" variant="primary" disabled={disabled || !valid || !dirty} onClick={() => onSave(hex.toUpperCase())}>{busy ? "저장 중…" : "저장"}</Button>
        <Button size="sm" disabled={disabled || setting.uniform_color === null} onClick={() => onSave(null)}>해제</Button>
      </div>
    </li>
  );
}
