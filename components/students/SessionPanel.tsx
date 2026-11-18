"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { TextField } from "@/components/ui/TextField";
import type { DescribedError } from "@/lib/cloud/errors";
import type { DevSessionInput } from "@/lib/cloud/types";

const SCHOOL_ID = /^[A-Za-z0-9_-]{1,80}$/;
const optionalInt = (v: string, min: number, max: number) =>
  v === "" || (/^\d+$/.test(v) && Number(v) >= min && Number(v) <= max);

/**
 * 세션이 없을 때 보이는 개발 전용 화면. 실제 로그인(비밀번호·MFA·패스키)은 클라우드 몫이라 여기서는 만들지 않고,
 * 로컬 서버의 가짜 세션을 만들어 목록을 볼 수 있게만 한다.
 */
export function SessionPanel({
  busy,
  error,
  onStart,
}: {
  busy: boolean;
  error: DescribedError | null;
  onStart: (input: DevSessionInput) => void;
}) {
  const [schoolId, setSchoolId] = useState("");
  const [year, setYear] = useState("2026");
  const [grade, setGrade] = useState("");
  const [classroom, setClassroom] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const found: Record<string, string> = {};
    if (!SCHOOL_ID.test(schoolId)) found.schoolId = "영문·숫자·밑줄·하이픈 1~80자로 입력해 주세요.";
    if (!/^\d{4}$/.test(year) || Number(year) < 2000 || Number(year) > 2100) found.year = "2000~2100 사이의 학년도예요.";
    if (!optionalInt(grade, 1, 12)) found.grade = "1~12";
    if (!optionalInt(classroom, 1, 99)) found.classroom = "1~99";
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    onStart({
      schoolId,
      year: Number(year),
      ...(grade ? { grade: Number(grade) } : {}),
      ...(classroom ? { classroom: Number(classroom) } : {}),
    });
  }

  return (
    <Card className="mx-auto w-full max-w-[520px] p-[22px]">
      <h2 className="text-lg font-bold text-ink">로그인이 필요해요</h2>
      <p className="mt-1 text-[13px] leading-5 text-muted">
        담당 학생 목록은 로그인한 세션에서만 열려요. 클라우드 로그인(비밀번호·추가 인증)은 이 화면에서 제공하지 않고,
        개발 중에는 로컬 서버의 가짜 세션으로 확인해요.
      </p>
      <div className="mt-4">
        <Notice tone="warn" title="개발 전용 세션">
          인증 없이 학교 코드와 학년도만으로 세션을 만들어요. 운영에서는 쓰지 않아요.
        </Notice>
      </div>
      <form noValidate onSubmit={submit} className="mt-4 space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField id="dev-school" label="학교 코드" value={schoolId} placeholder="school-a" maxLength={80}
            onChange={(e) => setSchoolId(e.target.value.trim())} error={errors.schoolId} disabled={busy} autoComplete="off" />
          <TextField id="dev-year" label="학년도" inputMode="numeric" value={year} maxLength={4}
            onChange={(e) => setYear(e.target.value.trim())} error={errors.year} disabled={busy} autoComplete="off" />
          <TextField id="dev-grade" label="학년 (선택)" inputMode="numeric" value={grade} maxLength={2}
            onChange={(e) => setGrade(e.target.value.trim())} error={errors.grade} disabled={busy} autoComplete="off" />
          <TextField id="dev-class" label="반 (선택)" inputMode="numeric" value={classroom} maxLength={2}
            onChange={(e) => setClassroom(e.target.value.trim())} error={errors.classroom} disabled={busy} autoComplete="off" />
        </div>
        {error ? <Notice tone="error" title={error.title}>{error.message}</Notice> : null}
        <Button type="submit" variant="primary" className="w-full" disabled={busy}>
          {busy ? "세션을 만드는 중…" : "개발용 세션 시작"}
        </Button>
      </form>
    </Card>
  );
}
