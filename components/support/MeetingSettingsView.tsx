"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { TextField } from "@/components/ui/TextField";
import { useMeetingSettings, type Person } from "@/hooks/useMeetingSettings";
import { MEETING_PERMISSIONS, type MeetingPolicy } from "@/lib/api/types";

const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/** 2월 29일과 없는 날짜는 서버가 거부한다. 같은 규칙으로 먼저 알려 준다. */
const validDate = (m: number, d: number) => m >= 1 && m <= 12 && d >= 1 && d <= DAYS[m - 1] && !(m === 2 && d === 29);
const num = (v: string) => (/^\d{1,2}$/.test(v) ? Number(v) : NaN);

export function MeetingSettingsView() {
  const s = useMeetingSettings();
  return (
    <>
      <PageHeader
        title="회의 설정"
        description="사례회의의 학년도 기준과 PDF 워터마크를 정하고, 교직원에게 회의 권한을 줘요."
      />
      {s.status === "loading" ? <p role="status" className="py-16 text-center text-sm text-muted">설정을 불러오는 중이에요…</p> : null}
      {s.status === "error" && s.loadError ? (
        <div className="space-y-3">
          <Notice tone="error" title={s.loadError.title}>{s.loadError.message}</Notice>
          <Button onClick={s.reload}>다시 시도</Button>
        </div>
      ) : null}
      {s.status === "ready" && s.policy ? (
        <>
          {s.error ? <Notice tone="error" title={s.error.title}>{s.error.message}</Notice> : null}
          <PolicyCard key={s.policy.version} policy={s.policy} busy={s.busy} saved={s.savedKey === "policy"} onSave={s.savePolicy} />
          <Card className="overflow-hidden">
            <CardHeader title="회의 권한 위임" aside={`${s.people.length}명`} />
            <p className="px-4 pb-3 text-xs text-muted">
              교감·담당교사의 학교 관리자 권한과는 별개예요. 체크를 모두 풀고 저장하면 위임한 권한을 모두 회수해요.
            </p>
            <div className="overflow-auto">
              <table className="w-full min-w-[640px] border-collapse text-[13px]">
                <thead>
                  <tr className="bg-th text-xs font-semibold text-muted">
                    <th scope="col" className="px-4 py-2.5 text-left">교직원</th>
                    {MEETING_PERMISSIONS.map((p) => (
                      <th key={p.id} scope="col" title={p.help} className="whitespace-nowrap px-2 py-2.5 text-center">{p.label}</th>
                    ))}
                    <th scope="col" className="px-4 py-2.5"><span className="sr-only">저장</span></th>
                  </tr>
                </thead>
                <tbody>
                  {s.people.map((p) => (
                    <PermissionRow
                      key={`${p.user_id}-${(s.grants[p.user_id] ?? []).join(",")}`}
                      person={p}
                      current={s.grants[p.user_id] ?? []}
                      busy={s.busy}
                      saved={s.savedKey === `grant:${p.user_id}`}
                      onSave={s.saveGrants}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      ) : null}
    </>
  );
}

function PolicyCard({
  policy,
  busy,
  saved,
  onSave,
}: {
  policy: MeetingPolicy;
  busy: boolean;
  saved: boolean;
  onSave: (input: Omit<MeetingPolicy, "version">) => Promise<boolean>;
}) {
  const [v, setV] = useState({
    sm: String(policy.year_start_month),
    sd: String(policy.year_start_day),
    gm: policy.graduation_month === null ? "" : String(policy.graduation_month),
    gd: policy.graduation_day === null ? "" : String(policy.graduation_day),
    watermark: policy.watermark,
  });
  const [touched, setTouched] = useState(false);

  const errors = {
    start: validDate(num(v.sm), num(v.sd)) ? undefined : "올바른 날짜를 입력해 주세요. (2월 29일은 안 돼요)",
    graduation:
      (v.gm === "" && v.gd === "") || (validDate(num(v.gm), num(v.gd)))
        ? undefined
        : "졸업 기준은 월·일을 함께, 올바른 날짜로 입력해 주세요. 쓰지 않으려면 둘 다 비워 주세요.",
  };
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV((p) => ({ ...p, [k]: e.target.value }));

  return (
    <Card>
      <CardHeader title="학교 회의 정책" />
      <form
        noValidate
        className="space-y-4 px-[18px] pb-[18px]"
        onSubmit={async (e) => {
          e.preventDefault();
          setTouched(true);
          if (errors.start || errors.graduation || busy) return;
          await onSave({
            year_start_month: num(v.sm),
            year_start_day: num(v.sd),
            graduation_month: v.gm === "" ? null : num(v.gm),
            graduation_day: v.gd === "" ? null : num(v.gd),
            watermark: v.watermark,
          });
        }}
      >
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-semibold text-ink">학년도 시작</legend>
          <div className="grid max-w-[260px] grid-cols-2 gap-2">
            <TextField id="p-sm" label="월" inputMode="numeric" maxLength={2} value={v.sm} onChange={set("sm")} disabled={busy} />
            <TextField id="p-sd" label="일" inputMode="numeric" maxLength={2} value={v.sd} onChange={set("sd")} disabled={busy} />
          </div>
          {touched && errors.start ? <p role="alert" className="mt-1 text-xs text-danger">{errors.start}</p> : null}
        </fieldset>
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-semibold text-ink">졸업 기준 <span className="font-normal text-muted">(선택)</span></legend>
          <div className="grid max-w-[260px] grid-cols-2 gap-2">
            <TextField id="p-gm" label="월" inputMode="numeric" maxLength={2} value={v.gm} onChange={set("gm")} disabled={busy} />
            <TextField id="p-gd" label="일" inputMode="numeric" maxLength={2} value={v.gd} onChange={set("gd")} disabled={busy} />
          </div>
          {touched && errors.graduation ? <p role="alert" className="mt-1 text-xs text-danger">{errors.graduation}</p> : null}
        </fieldset>
        <div className="max-w-[420px]">
          <TextField id="p-mark" label="PDF 워터마크" maxLength={200} value={v.watermark} onChange={set("watermark")} disabled={busy}
            hint="비우면 학교·회의 ID·발급 시각 워터마크만 들어가요." />
        </div>
        <div className="flex items-center gap-3">
          <Button type="submit" variant="primary" disabled={busy}>{busy ? "저장하는 중…" : "정책 저장"}</Button>
          {saved ? <span role="status" className="text-xs text-brand-dark">저장했어요.</span> : null}
        </div>
      </form>
    </Card>
  );
}

function PermissionRow({
  person,
  current,
  busy,
  saved,
  onSave,
}: {
  person: Person;
  current: string[];
  busy: boolean;
  saved: boolean;
  onSave: (userId: string, permissions: string[]) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState<string[]>(current);
  const dirty = draft.length !== current.length || draft.some((p) => !current.includes(p));
  const label = person.name ?? person.login_id;
  return (
    <tr className="border-t border-line-soft">
      <th scope="row" className="px-4 py-3 text-left">
        <span className="block text-sm font-bold text-ink">{label}{person.self ? <span className="ml-1.5 text-xs font-normal text-muted">(나)</span> : null}</span>
        <span className="block font-mono text-xs font-normal text-muted">{person.login_id}</span>
      </th>
      {MEETING_PERMISSIONS.map((p) => (
        <td key={p.id} className="px-2 py-3 text-center">
          <input
            type="checkbox"
            aria-label={`${label} · ${p.label}`}
            className="size-4 accent-brand"
            checked={draft.includes(p.id)}
            disabled={busy}
            onChange={() => setDraft((d) => (d.includes(p.id) ? d.filter((x) => x !== p.id) : [...d, p.id]))}
          />
        </td>
      ))}
      <td className="whitespace-nowrap px-4 py-3 text-right">
        {saved && !dirty ? <span role="status" className="mr-2 text-xs text-brand-dark">저장함</span> : null}
        <Button size="sm" disabled={busy || !dirty} onClick={() => void onSave(person.user_id, draft)}>저장</Button>
      </td>
    </tr>
  );
}
