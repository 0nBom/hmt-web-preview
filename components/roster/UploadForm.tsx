"use client";

import { FileSpreadsheet, FileText } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TextField } from "@/components/ui/TextField";
import type { FormErrors, FormValues } from "@/lib/roster/validate";
import { FileCard } from "./FileCard";

export function UploadForm({
  values,
  errors,
  busy,
  previewing,
  onField,
  onPreview,
  onReset,
}: {
  values: FormValues;
  errors: FormErrors;
  busy: boolean;
  previewing: boolean;
  onField: <K extends keyof FormValues>(key: K, value: FormValues[K]) => void;
  onPreview: () => void;
  onReset: () => void;
}) {
  const hasFile = !!values.pdf || !!values.xlsx;

  return (
    <Card className="p-[18px]">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          onPreview();
        }}
        className="space-y-4"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            id="school-id"
            label="학교 코드"
            value={values.schoolId}
            onChange={(e) => onField("schoolId", e.target.value.trim())}
            error={errors.school_id}
            hint="영문·숫자·밑줄·하이픈 1~80자"
            placeholder="school-a"
            maxLength={80}
            autoComplete="off"
            disabled={busy}
          />
          <TextField
            id="year"
            label="학년도"
            inputMode="numeric"
            value={values.year}
            onChange={(e) => onField("year", e.target.value.trim())}
            error={errors.year}
            hint="2000~2100"
            maxLength={4}
            autoComplete="off"
            disabled={busy}
          />
        </div>

        <div className="space-y-2.5">
          <FileCard
            icon={FileText}
            title="학생 명렬 (PDF)"
            description="학년·반·번호·성명이 있는 텍스트형 PDF · 스캔본은 안 돼요"
            accept="application/pdf,.pdf"
            file={values.pdf}
            error={errors.pdf}
            disabled={busy}
            onChange={(f) => onField("pdf", f)}
          />
          <FileCard
            icon={FileSpreadsheet}
            title="사진 명렬표 (XLSX)"
            description="셀에 삽입한 사진과 바로 아래 ‘번호번 성명’ 캡션"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            file={values.xlsx}
            error={errors.xlsx}
            disabled={busy}
            onChange={(f) => onField("xlsx", f)}
          />
          {errors.files ? (
            <p role="alert" className="text-xs text-danger">
              {errors.files}
            </p>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <Button type="submit" variant="primary" disabled={busy || !hasFile}>
            {previewing ? "분석하는 중…" : "미리보기"}
          </Button>
          <Button disabled={busy} onClick={onReset}>
            처음부터
          </Button>
          <p className="ml-auto text-xs text-muted">두 파일을 함께 올리면 PDF 명단을 기준으로 사진을 연결해요.</p>
        </div>
      </form>
    </Card>
  );
}
