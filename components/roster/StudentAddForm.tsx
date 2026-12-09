"use client";

import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { TextField } from "@/components/ui/TextField";
import { useStudentAdd } from "@/hooks/useStudentAdd";

/** 명렬표 파일 없이 학생 한 명을 직접 입력하고 사진과 함께 등록하는 폼. */
export function StudentAddForm() {
  const s = useStudentAdd();
  const v = s.values;
  return (
    <Card>
      <CardHeader title="학생 직접 추가" aside="파일 없이 한 명씩 등록해요" />
      <form
        className="space-y-4 px-[18px] pb-[18px]"
        onSubmit={(e) => {
          e.preventDefault();
          void s.submit();
        }}
      >
        {s.added ? (
          <Notice tone="success" title="학생을 등록했어요">
            {`${s.added.grade}학년 ${s.added.class_no}반 ${s.added.student_no}번 ${s.added.name}${s.added.photo ? " · 사진 포함" : " · 사진 없음"}. 이어서 다음 학생을 입력할 수 있어요.`}
          </Notice>
        ) : null}
        {s.error ? <Notice tone="error" title={s.error.title}>{s.error.message}</Notice> : null}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <TextField id="add-year" label="학년도" inputMode="numeric" maxLength={4} placeholder="2026" value={v.year} error={s.errors.year} disabled={s.busy} onChange={(e) => s.set("year", e.target.value)} />
          <TextField id="add-grade" label="학년" inputMode="numeric" maxLength={1} placeholder="1" value={v.grade} error={s.errors.grade} disabled={s.busy} onChange={(e) => s.set("grade", e.target.value)} />
          <TextField id="add-class" label="반" inputMode="numeric" maxLength={2} placeholder="3" value={v.classNo} error={s.errors.classNo} disabled={s.busy} onChange={(e) => s.set("classNo", e.target.value)} />
          <TextField id="add-no" label="번호" inputMode="numeric" maxLength={3} placeholder="12" value={v.studentNo} error={s.errors.studentNo} disabled={s.busy} onChange={(e) => s.set("studentNo", e.target.value)} />
        </div>
        <div className="max-w-sm">
          <TextField id="add-name" label="이름" maxLength={30} placeholder="학생 이름" value={v.name} disabled={s.busy} onChange={(e) => s.set("name", e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="add-photo" className="block text-[13px] font-semibold text-ink">사진 (선택)</label>
          <div className="flex items-center gap-3">
            {s.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img alt="선택한 사진 미리보기" src={`data:${s.photo.mime};base64,${s.photo.content_base64}`} className="h-[74px] w-14 rounded-[8px] border border-line object-cover" />
            ) : null}
            <input
              id="add-photo"
              type="file"
              accept="image/png,image/jpeg"
              disabled={s.busy}
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                void s.choosePhoto(f);
                if (!f) e.target.value = "";
              }}
              className="block w-full max-w-sm text-[13px] text-ink-2 file:mr-3 file:h-9 file:rounded-[9px] file:border file:border-line file:bg-surface file:px-3.5 file:text-[13px] file:font-semibold file:text-ink"
            />
          </div>
          {s.photoError ? <p role="alert" className="text-xs text-danger">{s.photoError}</p> : <p className="text-xs text-muted">PNG·JPEG · 올리기 전에 작게 줄이고 촬영 정보(EXIF)는 지워요.</p>}
        </div>
        <Button type="submit" variant="primary" disabled={!s.canSubmit}>{s.busy ? "등록하는 중…" : "학생 등록"}</Button>
      </form>
    </Card>
  );
}
