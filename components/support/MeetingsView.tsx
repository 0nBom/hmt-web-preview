"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { TextField } from "@/components/ui/TextField";
import { useMeetingList, type StudentFilter } from "@/hooks/useMeetings";
import type { MeetingSummary } from "@/lib/api/types";
import { SUPPORT_LEVEL_LABEL, shortDate } from "@/lib/support/derive";
import { useMeetingDraft } from "@/lib/support/draft";
import { useSupportPaths } from "./useSupportPaths";

type Tab = "draft" | "done";
const int = (v: string) => (/^\d{1,3}$/.test(v) ? Number(v) : NaN);
const area = "w-full rounded-[10px] border border-line bg-surface px-3.5 py-2.5 text-sm leading-5 text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-brand disabled:bg-canvas";

/** 학생으로 찾기. 명세상 학년·반·번호·이름을 모두 함께 보내야 해서 네 칸을 다 채워야 적용돼요. */
function StudentFilterBar({ onApply }: { onApply: (filter: StudentFilter | null) => void }) {
  const [v, setV] = useState({ grade: "", class_no: "", student_no: "", name: "" });
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = "h-9 rounded-[9px] border border-line bg-surface px-2.5 text-[13px] text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-brand";
  return (
    <form
      noValidate
      className="flex flex-wrap items-end gap-2 border-b border-line-soft px-3.5 py-3"
      onSubmit={(e) => {
        e.preventDefault();
        const g = int(v.grade), c = int(v.class_no), n = int(v.student_no);
        if (!(g >= 1 && g <= 6) || !(c >= 1) || !(n >= 1) || !v.name.trim()) {
          setError("학년(1~6)·반·번호·이름을 모두 입력해 주세요.");
          return;
        }
        setError(null);
        setActive(true);
        onApply({ grade: g, class_no: c, student_no: n, name: v.name.trim() });
      }}
    >
      <span className="text-[13px] font-semibold text-ink">학생으로 찾기</span>
      <input aria-label="학년" inputMode="numeric" maxLength={1} placeholder="학년" className={`${input} w-14`} value={v.grade} onChange={(e) => setV({ ...v, grade: e.target.value })} />
      <input aria-label="반" inputMode="numeric" maxLength={2} placeholder="반" className={`${input} w-14`} value={v.class_no} onChange={(e) => setV({ ...v, class_no: e.target.value })} />
      <input aria-label="번호" inputMode="numeric" maxLength={3} placeholder="번호" className={`${input} w-16`} value={v.student_no} onChange={(e) => setV({ ...v, student_no: e.target.value })} />
      <input aria-label="이름" maxLength={100} placeholder="이름" className={`${input} w-28`} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
      <Button size="sm" type="submit">찾기</Button>
      {active ? (
        <Button
          size="sm"
          onClick={() => {
            setV({ grade: "", class_no: "", student_no: "", name: "" });
            setActive(false);
            setError(null);
            onApply(null);
          }}
        >
          전체 보기
        </Button>
      ) : null}
      {error ? <p role="alert" className="w-full text-xs text-danger">{error}</p> : null}
    </form>
  );
}

export function MeetingsView() {
  const router = useRouter();
  const paths = useSupportPaths();
  const s = useMeetingList();
  const [tab, setTab] = useState<Tab>("draft");

  const draft = useMeetingDraft();
  // 감지 화면에서 넘어온 학생 이름·사유로 폼을 미리 채운다(한 번만).
  const [form, setForm] = useState(() => ({
    grade: "",
    class_no: "",
    student_no: "",
    name: draft.studentName ?? "",
    title: draft.studentName ? `${draft.studentName} 사례회의` : "",
    reason: draft.reason ?? "",
  }));
  const [touched, setTouched] = useState(false);
  const clearDraft = draft.clear;
  useEffect(() => {
    clearDraft();
  }, [clearDraft]);

  const errors = {
    grade: int(form.grade) >= 1 && int(form.grade) <= 6 ? undefined : "1~6",
    class_no: int(form.class_no) >= 1 ? undefined : "1~99",
    student_no: int(form.student_no) >= 1 ? undefined : "1~999",
    name: form.name.trim() ? undefined : "이름을 입력해 주세요.",
    title: form.title.trim() ? undefined : "제목을 입력해 주세요.",
    reason: form.reason.trim() ? undefined : "회의가 필요한 이유를 적어 주세요.",
  };
  const invalid = Object.values(errors).some(Boolean);
  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value })),
    error: touched ? errors[key] : undefined,
    disabled: s.creating,
  });

  const shown = s.meetings.filter((m) => (tab === "draft" ? m.state === "DRAFT" : m.state === "FINALIZED"));
  const count = (state: MeetingSummary["state"]) => s.meetings.filter((m) => m.state === state).length;

  return (
    <>
      <PageHeader title="사례회의" description="회의를 만들면 근거 자료가 모이고, 의견을 적어 지원 수준을 확정해요." />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card className="overflow-hidden">
          <StudentFilterBar onApply={s.applyFilter} />
          <div className="flex items-center gap-1 px-3.5 pt-3" role="tablist" aria-label="회의 구분">
            {([["draft", "진행 중", count("DRAFT")], ["done", "확정한 회의", count("FINALIZED")]] as const).map(([id, label, n]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`rounded-[9px] px-3 py-1.5 text-[13px] font-semibold focus-visible:outline-2 focus-visible:outline-brand ${tab === id ? "bg-brand-soft text-brand-dark" : "text-muted hover:bg-canvas"}`}
              >
                {label} <span className="font-normal">{s.status === "ready" ? n : "-"}</span>
              </button>
            ))}
          </div>

          {s.status === "loading" ? (
            <p role="status" className="px-4 py-10 text-center text-sm text-muted">회의를 불러오는 중이에요…</p>
          ) : null}
          {s.status === "error" && s.error ? (
            <div className="space-y-3 px-4 py-4">
              <Notice tone="error" title={s.error.title}>{s.error.message}</Notice>
              <Button onClick={s.reload}>다시 시도</Button>
            </div>
          ) : null}
          {s.status === "ready" ? (
            shown.length === 0 ? (
              <p className="px-4 py-10 text-center text-[13px] text-muted">
                {tab === "draft" ? "진행 중인 회의가 없어요." : "확정한 회의가 없어요."}{" "}
                <Link href={paths.detections} className="font-semibold text-brand underline-offset-2 hover:underline">
                  감지 학생 보기
                </Link>
              </p>
            ) : (
              <table className="mt-2 w-full border-collapse text-[13px]">
                <thead>
                  <tr className="bg-th text-xs font-semibold text-muted">
                    <th scope="col" className="px-4 py-2.5 text-left">제목</th>
                    <th scope="col" className="px-4 py-2.5 text-left">학년도</th>
                    <th scope="col" className="px-4 py-2.5 text-left">지원 수준</th>
                    <th scope="col" className="px-4 py-2.5 text-left">만든 날</th>
                    <th scope="col" className="px-4 py-2.5"><span className="sr-only">열기</span></th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((m) => (
                    <tr key={m.id} className="border-t border-line-soft">
                      <th scope="row" className="px-4 py-3 text-left text-sm font-bold text-ink">{m.title}</th>
                      <td className="px-4 py-3 text-ink-2">{m.academic_year}</td>
                      <td className="px-4 py-3">
                        {m.support_level ? <Badge tone="info">{SUPPORT_LEVEL_LABEL[m.support_level]}</Badge> : <span className="text-muted">미정</span>}
                      </td>
                      <td className="px-4 py-3 text-muted">{shortDate(m.created_at)}</td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={paths.meeting(m.id)}
                          className="inline-flex h-[34px] items-center rounded-[9px] border border-line bg-surface px-3.5 text-[13px] font-semibold text-ink hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand"
                        >
                          {m.state === "DRAFT" ? "회의 열기" : "자료 보기"}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : null}
        </Card>

        <Card>
          <CardHeader title="새 사례회의" />
          <form
            noValidate
            className="space-y-3.5 px-[18px] pb-[18px]"
            onSubmit={async (e) => {
              e.preventDefault();
              setTouched(true);
              if (invalid || s.creating) return;
              const made = await s.create({
                student: { grade: int(form.grade), class_no: int(form.class_no), student_no: int(form.student_no), name: form.name.trim() },
                title: form.title.trim(),
                reason: form.reason.trim(),
              });
              if (made) router.push(paths.meeting(made.id));
            }}
          >
            <div className="grid grid-cols-3 gap-2">
              <TextField id="m-grade" label="학년" inputMode="numeric" maxLength={2} {...field("grade")} />
              <TextField id="m-class" label="반" inputMode="numeric" maxLength={2} {...field("class_no")} />
              <TextField id="m-no" label="번호" inputMode="numeric" maxLength={3} {...field("student_no")} />
            </div>
            <TextField id="m-name" label="학생 이름" autoComplete="off" maxLength={30} {...field("name")} />
            <TextField id="m-title" label="회의 제목" autoComplete="off" maxLength={200} {...field("title")} />
            <div>
              <label htmlFor="m-reason" className="mb-1.5 block text-[13px] font-semibold text-ink">회의 사유</label>
              <textarea
                id="m-reason"
                rows={4}
                maxLength={2000}
                value={form.reason}
                disabled={s.creating}
                aria-invalid={touched && errors.reason ? true : undefined}
                onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                className={area}
              />
              {touched && errors.reason ? <p className="mt-1 text-xs text-danger">{errors.reason}</p> : null}
            </div>
            {s.createError ? <Notice tone="error" title={s.createError.title}>{s.createError.message}</Notice> : null}
            <Button type="submit" variant="primary" className="w-full" disabled={s.creating}>
              {s.creating ? "만드는 중…" : "회의 만들기"}
            </Button>
          </form>
        </Card>
      </div>
    </>
  );
}
