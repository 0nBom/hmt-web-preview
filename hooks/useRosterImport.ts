"use client";

import { useCallback, useRef, useState } from "react";
import { commitRoster, previewRoster } from "@/lib/roster/client";
import { describeError, type DescribedError } from "@/lib/roster/errors";
import type { CommitResult, Preview, RosterInput } from "@/lib/roster/types";
import { toInput, validateForm, type FormErrors, type FormValues } from "@/lib/roster/validate";

const DEFAULT_YEAR = "2026";

type Status = "idle" | "previewing" | "committing";

/** 미리보기를 만든 입력의 사본. 확정은 반드시 이 입력(같은 File)으로 다시 보낸다. */
type Snapshot = { input: RosterInput; preview: Preview };

/**
 * 명렬표 등록 화면 상태.
 * - 학교 코드·학년도·파일 중 하나라도 바뀌면 미리보기·review_id·결과를 지우고, 진행 중인 요청도 무시한다.
 * - 응답은 요청 번호(seq)가 현재와 같을 때만 반영한다(늦게 끝난 이전 요청 방지).
 * - 명렬표 응답과 파일은 이 훅의 메모리에만 두고 storage·분석에 보내지 않는다.
 */
export function useRosterImport() {
  const [values, setValues] = useState<FormValues>({
    schoolId: "",
    year: DEFAULT_YEAR,
    pdf: null,
    xlsx: null,
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [result, setResult] = useState<CommitResult | null>(null);
  const [error, setError] = useState<DescribedError | null>(null);

  const seq = useRef(0);
  const controller = useRef<AbortController | null>(null);

  /** 진행 중인 요청을 무효로 만들고 이전 결과를 지운다. */
  const invalidate = useCallback(() => {
    seq.current += 1;
    controller.current?.abort();
    controller.current = null;
    setStatus("idle");
    setSnapshot(null);
    setResult(null);
    setError(null);
  }, []);

  const setField = useCallback(
    <K extends keyof FormValues>(key: K, value: FormValues[K]) => {
      invalidate();
      setErrors({});
      setValues((prev) => ({ ...prev, [key]: value }));
    },
    [invalidate],
  );

  const reset = useCallback(() => {
    invalidate();
    setErrors({});
    setValues({ schoolId: "", year: DEFAULT_YEAR, pdf: null, xlsx: null });
  }, [invalidate]);

  const preview = useCallback(async () => {
    if (status !== "idle") return;
    const found = validateForm(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const input = toInput(values);
    const id = ++seq.current;
    controller.current = new AbortController();
    setStatus("previewing");
    setSnapshot(null);
    setResult(null);
    setError(null);
    try {
      const data = await previewRoster(input, controller.current.signal);
      if (id !== seq.current) return;
      setSnapshot({ input, preview: data });
    } catch (e) {
      if (id !== seq.current) return;
      const described = describeError(e);
      setError(described);
      if (described.fields) setErrors(described.fields);
    } finally {
      if (id === seq.current) setStatus("idle");
    }
  }, [status, values]);

  const commit = useCallback(async () => {
    if (status !== "idle" || !snapshot || !snapshot.preview.can_commit || result) return;
    const id = ++seq.current;
    controller.current = new AbortController();
    setStatus("committing");
    setError(null);
    try {
      const data = await commitRoster(snapshot.input, snapshot.preview, controller.current.signal);
      if (id !== seq.current) return;
      setResult(data);
    } catch (e) {
      if (id !== seq.current) return;
      const described = describeError(e);
      setError(described);
      // 입력이 바뀌었거나 충돌한 경우 이전 미리보기는 더는 믿을 수 없다.
      if (described.needsNewPreview) setSnapshot(null);
    } finally {
      if (id === seq.current) setStatus("idle");
    }
  }, [status, snapshot, result]);

  return {
    values,
    errors,
    status,
    preview: snapshot?.preview ?? null,
    result,
    error,
    canCommit: status === "idle" && !!snapshot?.preview.can_commit && !result,
    setField,
    reset,
    runPreview: preview,
    runCommit: commit,
  };
}
