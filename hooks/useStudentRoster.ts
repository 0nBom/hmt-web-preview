"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ROSTER_TOTAL_MAX, secureUpload } from "@/lib/roster/secure";
import { describeError, type DescribedError } from "@/lib/api/errors";
import type { LocalRosterPreview, LocalRosterSaved } from "@/lib/api/types";

/** 한국 학년도는 3월에 시작한다(1·2월은 전 학년도). 날짜는 렌더가 아니라 이벤트·효과 안에서만 읽는다. */
export const currentSchoolYear = () => {
  const now = new Date();
  return now.getMonth() < 2 ? now.getFullYear() - 1 : now.getFullYear();
};

type Busy = "preview" | "commit" | null;

/**
 * 교내 Pi가 복호화해 미리보기를 만들고, 같은 파일과 review_id를 명시적으로 확정한다.
 * 파일·미리보기는 이 훅의 메모리에만 두고 storage·로그에 남기지 않는다.
 * 파일이나 학년도를 바꾸면 이전 미리보기는 더는 확정할 수 없어서 지운다.
 */
export function useStudentRoster(piKey: CryptoKey) {
  const [xlsx, setXlsxState] = useState<File | null>(null);
  const [pdf, setPdfState] = useState<File | null>(null);
  const [year, setYearState] = useState("");
  const [fileErrors, setFileErrors] = useState<{ xlsx?: string; pdf?: string }>({});
  const [preview, setPreview] = useState<LocalRosterPreview | null>(null);
  const [saved, setSaved] = useState<LocalRosterSaved | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<DescribedError | null>(null);
  const yearRef = useRef("");
  const seq = useRef(0);
  const [revision, setRevision] = useState(0);
  const active = useRef<AbortController | null>(null);

  // A revision is consumed synchronously, before React disables the buttons.
  const advance = useCallback(() => setRevision(++seq.current), []);

  const [selectionKey, setSelectionKey] = useState(piKey);
  if (selectionKey !== piKey) {
    setSelectionKey(piKey);
    setPreview(null);
    setSaved(null);
    setError(null);
    setBusy(null);
    setXlsxState(null);
    setPdfState(null);
    setFileErrors({});
  }

  useLayoutEffect(() => () => {
    seq.current += 1;
    active.current?.abort();
    active.current = null;
  }, [piKey]);

  // 학년도 기본값은 올해(3월 시작). 마운트 뒤에 한 번만 정한다.
  useEffect(() => {
    const t = setTimeout(() => {
      if (yearRef.current === "") {
        yearRef.current = String(currentSchoolYear());
        setYearState(yearRef.current);
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const invalidate = useCallback(() => {
    advance();
    active.current?.abort();
    active.current = null;
    setPreview(null);
    setSaved(null);
    setError(null);
    setBusy(null);
  }, [advance]);

  const choose = useCallback((kind: "xlsx" | "pdf", file: File | null) => {
    invalidate();
    const other = kind === "xlsx" ? pdf : xlsx;
    const tooBig = file && file.size + (other?.size ?? 0) > ROSTER_TOTAL_MAX
      ? "선택한 파일을 추가하지 않았어요. XLSX와 PDF를 합해 2 MiB 이하여야 해요."
      : undefined;
    setFileErrors((e) => ({ ...e, [kind]: tooBig }));
    const next = tooBig ? null : file;
    if (kind === "xlsx") setXlsxState(next);
    else setPdfState(next);
  }, [invalidate, xlsx, pdf]);

  const setYear = useCallback((v: string) => {
    invalidate();
    yearRef.current = v;
    setYearState(v);
  }, [invalidate]);

  const yearNo = /^\d{4}$/.test(year) ? Number(year) : NaN;
  const yearValid = yearNo >= 2000 && yearNo <= 2100;
  const yearError = year !== "" && !yearValid ? "2000~2100 사이 4자리 숫자로 입력해 주세요. 예: 2026" : undefined;
  const hasFile = xlsx !== null || pdf !== null;
  const totalBytes = (xlsx?.size ?? 0) + (pdf?.size ?? 0);
  const canPreview = hasFile && totalBytes > 0 && totalBytes <= ROSTER_TOTAL_MAX && !fileErrors.xlsx && !fileErrors.pdf && yearValid && busy === null;

  const submit = async (op: "preview" | "commit") => {
    if (!canPreview || revision !== seq.current || active.current) return;
    if (op === "commit" && !preview?.can_commit) return;
    const controller = new AbortController();
    active.current = controller;
    advance();
    setBusy(op);
    setError(null);
    try {
      if (op === "preview") {
        setPreview(null);
        setSaved(null);
        const result = await secureUpload("preview", piKey, yearNo, { xlsx, pdf }, undefined, controller.signal);
        if (controller.signal.aborted) return;
        setPreview(result);
      } else if (preview) {
        const result = await secureUpload("commit", piKey, yearNo, { xlsx, pdf }, preview.review_id, controller.signal);
        if (controller.signal.aborted) return;
        setSaved(result);
        setPreview(null);
        setXlsxState(null);
        setPdfState(null);
        setFileErrors({});
      }
    } catch (e) {
      if (!controller.signal.aborted) setError(describeError(e));
    } finally {
      if (active.current === controller) {
        active.current = null;
        setBusy(null);
      }
    }
  };
  const runPreview = () => submit("preview");
  const confirm = () => submit("commit");

  return { xlsx, pdf, choose, fileErrors, year, setYear, yearError, canPreview, preview, saved, busy, error, runPreview, confirm };
}
