"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { commitRoster, getOverview, previewRoster } from "@/lib/api/endpoints";
import { describeError, type DescribedError } from "@/lib/api/errors";
import { queryKeys } from "@/lib/query/keys";
import type { LocalRosterPreview, LocalRosterSaved } from "@/lib/api/types";

/** 서버가 받는 파일 크기: 파일당 16 MiB */
export const ROSTER_FILE_MAX = 16 * 1024 * 1024;

/** 한국 학년도는 3월에 시작한다(1·2월은 전 학년도). 날짜는 렌더가 아니라 이벤트·효과 안에서만 읽는다. */
export const currentSchoolYear = () => {
  const now = new Date();
  return now.getMonth() < 2 ? now.getFullYear() - 1 : now.getFullYear();
};

type Busy = "preview" | "commit" | null;

/**
 * 학생 명렬표 올리기: XLSX(셀 사진 포함)나 텍스트 PDF를 서버에 보내 미리보기를 받고, 문제가 없으면 같은 파일과 review_id로 확정한다.
 * 파일은 서버가 읽는다. 파일·미리보기는 이 훅의 메모리에만 두고 storage·로그에 남기지 않는다.
 * 파일이나 학년도를 바꾸면 이전 미리보기는 더는 확정할 수 없어서 지운다.
 */
export function useStudentRoster() {
  const client = useQueryClient();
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

  const invalidate = () => {
    seq.current += 1;
    setPreview(null);
    setSaved(null);
    setError(null);
    setBusy(null);
  };

  const choose = useCallback((kind: "xlsx" | "pdf", file: File | null) => {
    invalidate();
    const tooBig = file && file.size > ROSTER_FILE_MAX ? "파일은 16 MiB 이하여야 해요." : undefined;
    setFileErrors((e) => ({ ...e, [kind]: tooBig }));
    const next = tooBig ? null : file;
    if (kind === "xlsx") setXlsxState(next);
    else setPdfState(next);
  }, []);

  const setYear = useCallback((v: string) => {
    invalidate();
    yearRef.current = v;
    setYearState(v);
  }, []);

  const yearNo = /^\d{4}$/.test(year) ? Number(year) : NaN;
  const yearValid = yearNo >= 2000 && yearNo <= 2100;
  const yearError = year !== "" && !yearValid ? "2000~2100 사이 4자리 숫자로 입력해 주세요. 예: 2026" : undefined;
  const hasFile = xlsx !== null || pdf !== null;
  const canPreview = hasFile && yearValid && busy === null;

  const form = useCallback(
    (schoolId: string, reviewId?: string) => {
      const f = new FormData();
      f.set("school_id", schoolId);
      f.set("year", String(yearNo));
      if (reviewId) f.set("review_id", reviewId);
      if (xlsx) f.set("xlsx", xlsx);
      if (pdf) f.set("pdf", pdf);
      return f;
    },
    [xlsx, pdf, yearNo],
  );

  const runPreview = useCallback(async () => {
    if (!canPreview) return;
    const id = ++seq.current;
    setBusy("preview");
    setError(null);
    setSaved(null);
    setPreview(null);
    try {
      const { school } = await getOverview();
      const result = await previewRoster(form(school.school_id));
      if (id !== seq.current) return;
      setPreview(result);
    } catch (e) {
      if (id === seq.current) setError(describeError(e));
    } finally {
      if (id === seq.current) setBusy(null);
    }
  }, [canPreview, form]);

  const confirm = useCallback(async () => {
    if (!preview?.can_commit || busy !== null) return;
    const id = ++seq.current;
    setBusy("commit");
    setError(null);
    try {
      const { school } = await getOverview();
      const result = await commitRoster(form(school.school_id, preview.review_id));
      if (id !== seq.current) return;
      setSaved(result);
      // 명단이 바뀌었으니 캐시된 학생 목록은 낡은 값이다.
      void client.invalidateQueries({ queryKey: queryKeys.students.all });
      setPreview(null);
      setXlsxState(null);
      setPdfState(null);
    } catch (e) {
      if (id === seq.current) setError(describeError(e));
    } finally {
      if (id === seq.current) setBusy(null);
    }
  }, [preview, busy, form, client]);

  return { xlsx, pdf, choose, fileErrors, year, setYear, yearError, canPreview, preview, saved, busy, error, runPreview, confirm };
}
