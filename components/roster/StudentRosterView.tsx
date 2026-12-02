"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { TextField } from "@/components/ui/TextField";
import { confirmStudentRoster, getOverview } from "@/lib/api/endpoints";
import { describeError, type DescribedError } from "@/lib/api/errors";
import { STUDENT_ROSTER_MAX } from "@/lib/api/types";
import { parseStudents } from "@/lib/roster/students";

/** 학생 명단 올리기: 학년·반·번호를 적어 이 학교의 학생으로 확정한다. */
export function StudentRosterView() {
  const [text, setText] = useState("");
  const [year, setYear] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DescribedError | null>(null);
  const [done, setDone] = useState<number | null>(null);

  const parsed = useMemo(() => parseStudents(text), [text]);
  const yearNo = /^\d{4}$/.test(year) ? Number(year) : NaN;
  const yearError = year !== "" && Number.isNaN(yearNo) ? "4자리 숫자로 입력해 주세요. 예: 2026" : undefined;
  const ready = parsed.students.length > 0 && parsed.errors.length === 0 && !Number.isNaN(yearNo) && confirmed && !busy;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      const { school } = await getOverview();
      const validFrom = new Date().toISOString();
      const result = await confirmStudentRoster(
        parsed.students.map((s) => ({
          student_id: crypto.randomUUID(),
          school_id: school.school_id,
          academic_year: yearNo,
          grade: s.grade,
          class_no: s.class_no,
          student_no: s.student_no,
          valid_from: validFrom,
        })),
      );
      setDone(result.ids.length);
      setText("");
      setConfirmed(false);
    } catch (err) {
      setError(describeError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="학생 명단" description="학년·반·번호별 학생을 이 학교에 등록해요. 등록한 학생이 담임교사의 담당 학생과 사례회의 대상이 돼요." />
      <Notice title="이름은 올리지 않아요">
        서버의 학생 명단에는 학년·반·번호만 들어가요. 학생 이름은 이 화면에서 받지 않아요.
      </Notice>
      {error ? <Notice tone="error" title={error.title}>{error.message}</Notice> : null}
      {done !== null ? <Notice tone="success" title={`${done}명을 등록했어요`}>사례회의에서 같은 학년·반·번호로 회의를 만들 수 있어요.</Notice> : null}

      <Card>
        <CardHeader title="명단 입력" aside={`${parsed.students.length}명`} />
        <form noValidate className="space-y-4 px-[18px] pb-[18px]" onSubmit={submit}>
          <div className="max-w-[200px]">
            <TextField
              id="academic-year"
              label="학년도"
              inputMode="numeric"
              placeholder="2026"
              maxLength={4}
              value={year}
              error={yearError}
              onChange={(e) => setYear(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="students" className="mb-1.5 block text-[13px] font-semibold text-ink">학생 (한 줄에 한 명, 학년 반 번호)</label>
            <textarea
              id="students"
              rows={8}
              className="w-full rounded-[10px] border border-line bg-surface px-3.5 py-2.5 font-mono text-sm text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-brand"
              placeholder={"1 1 1\n1 1 2\n1 1 3"}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <p className="mt-1 text-xs text-muted">{`공백·쉼표·하이픈으로 나눠요. 한 번에 ${STUDENT_ROSTER_MAX}명까지 올릴 수 있어요.`}</p>
          </div>
          {parsed.errors.length > 0 ? (
            <Notice tone="warn" title="확인해 주세요">{parsed.errors.slice(0, 5).join("\n")}</Notice>
          ) : null}
          <label className="flex items-start gap-2 text-[13px] text-ink">
            <input type="checkbox" className="mt-0.5 size-4" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
            <span>입력한 학생이 이 학교의 실제 학적과 같은지 확인했고, 명단으로 확정해요.</span>
          </label>
          <Button type="submit" variant="primary" disabled={!ready}>
            {busy ? "올리는 중…" : "명단 확정하기"}
          </Button>
        </form>
      </Card>
    </>
  );
}
