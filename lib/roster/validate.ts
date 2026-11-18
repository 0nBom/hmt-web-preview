import { MAX_BODY_BYTES, MAX_FILE_BYTES } from "./localApi";
import type { FieldName } from "./types";

export type FormValues = { schoolId: string; year: string; pdf: File | null; xlsx: File | null };
export type FormErrors = Partial<Record<FieldName | "files", string>>;

const SCHOOL_ID = /^[A-Za-z0-9_-]{1,80}$/;

/** 서버가 어차피 검사하지만, 요청 전에 알려 주면 기다리지 않아도 돼요. */
export function validateForm(v: FormValues): FormErrors {
  const e: FormErrors = {};
  if (!SCHOOL_ID.test(v.schoolId)) e.school_id = "영문·숫자·밑줄·하이픈 1~80자로 입력해 주세요.";
  const year = Number(v.year);
  if (!/^\d+$/.test(v.year) || year < 2000 || year > 2100) e.year = "2000~2100 사이의 학년도를 입력해 주세요.";
  if (!v.pdf && !v.xlsx) e.files = "PDF나 XLSX를 하나 이상 선택해 주세요.";
  if (v.pdf && v.pdf.size > MAX_FILE_BYTES) e.pdf = "파일은 16 MiB 이하여야 해요.";
  if (v.xlsx && v.xlsx.size > MAX_FILE_BYTES) e.xlsx = "파일은 16 MiB 이하여야 해요.";
  if ((v.pdf?.size ?? 0) + (v.xlsx?.size ?? 0) > MAX_BODY_BYTES) e.files = "전체 업로드는 34 MiB 이하여야 해요.";
  return e;
}

export function toInput(v: FormValues) {
  return {
    schoolId: v.schoolId,
    year: Number(v.year),
    ...(v.pdf ? { pdf: v.pdf } : {}),
    ...(v.xlsx ? { xlsx: v.xlsx } : {}),
  };
}
