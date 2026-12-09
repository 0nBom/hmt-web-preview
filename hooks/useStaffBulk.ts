"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { issueStaffBatch, previewStaffImport } from "@/lib/api/endpoints";
import { STAFF_BATCH_MAX, type StaffBatchResult, type StaffBatchRow, type StaffImportPreview, type DutyCode } from "@/lib/api/types";
import { LOGIN_ID, normalizePhone } from "@/lib/api/validate";
import { MAX_ROSTER_BYTES, toBase64 } from "@/lib/roster/format";
import { describeError, type DescribedError } from "@/lib/school/errors";

/** 미리보기 줄마다 관리자가 정하는 값: 발급 여부, 아이디, 담임 반 */
/** `duties`는 명렬에 적힌 직무(담임 제외). 발급할 때 그대로 보낸다. */
export type BulkRow = { checked: boolean; login_id: string; homeroom: boolean; grade: string; class_no: string; duties: DutyCode[] };
type Step = "upload" | "review" | "done";

const homeroomOk = (v: BulkRow) => /^[1-6]$/.test(v.grade) && /^\d{1,2}$/.test(v.class_no) && Number(v.class_no) >= 1 && Number(v.class_no) <= 50;

/** 서버의 row_id를 요청 규칙(영문·숫자·_-, 64자 이하)에 맞춘다. */
const rowKey = (id: string) => id.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 64) || "row";

/**
 * 명렬(XLSX)로 교직원 계정을 일괄 발급하는 흐름: 파일 → 미리보기(계정 생성 없음) → 줄마다 아이디·담임 반 → 발급(최대 100명).
 * 파일·명단·활성화 코드는 이 훅의 메모리에만 두고 storage·로그에 남기지 않는다.
 */
export function useStaffBulk(onIssued: () => void) {
  const [step, setStep] = useState<Step>("upload");
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | undefined>();
  const [preview, setPreview] = useState<StaffImportPreview | null>(null);
  const [rows, setRows] = useState<Record<string, BulkRow>>({});
  const [busy, setBusy] = useState<"preview" | "issue" | null>(null);
  const [error, setError] = useState<DescribedError | null>(null);
  const [result, setResult] = useState<StaffBatchResult | null>(null);
  const [touched, setTouched] = useState(false);
  // 같은 본문을 다시 보낼 때는 같은 멱등 키를 써서 중복 발급을 막는다.
  const attempt = useRef<{ body: string; key: string } | null>(null);

  const choose = useCallback((next: File | null) => {
    setFile(next);
    setError(null);
    setFileError(next && next.size > MAX_ROSTER_BYTES ? "파일은 1 MiB 이하여야 해요." : undefined);
  }, []);

  const runPreview = useCallback(async () => {
    if (!file || fileError || busy) return;
    setBusy("preview");
    setError(null);
    try {
      const data = await previewStaffImport(await toBase64(file));
      const next: Record<string, BulkRow> = {};
      let count = 0;
      for (const r of data.rows) {
        const pick = r.selectable && count < STAFF_BATCH_MAX;
        if (pick) count += 1;
        // 명렬에 직무와 담임 반이 적혀 있으면 미리 채운다(고칠 수 있다).
        const a = r.account;
        const homeroom = a?.duty_codes?.includes("HOMEROOM") ?? false;
        next[r.row_id] = {
          checked: pick,
          login_id: r.suggested_login_id,
          homeroom,
          grade: homeroom && a?.grade != null ? String(a.grade) : "",
          class_no: homeroom && a?.class_no != null ? String(a.class_no) : "",
          duties: (a?.duty_codes ?? []).filter((c) => c !== "HOMEROOM"),
        };
      }
      setPreview(data);
      setRows(next);
      setTouched(false);
      setStep("review");
    } catch (e) {
      setError(describeError(e));
    } finally {
      setBusy(null);
    }
  }, [file, fileError, busy]);

  const patch = useCallback((id: string, change: Partial<BulkRow>) => {
    setRows((all) => ({ ...all, [id]: { ...all[id], ...change } }));
  }, []);

  const selected = useMemo(() => (preview ? preview.rows.filter((r) => rows[r.row_id]?.checked) : []), [preview, rows]);
  const idCounts = new Map<string, number>();
  for (const r of selected) idCounts.set(rows[r.row_id].login_id, (idCounts.get(rows[r.row_id].login_id) ?? 0) + 1);

  /** 줄마다의 문제. 비어 있으면 발급할 수 있다. */
  const problem = (rowId: string): string | undefined => {
    const v = rows[rowId];
    if (!v?.checked) return undefined;
    if (!LOGIN_ID.test(v.login_id)) return "아이디는 영문·숫자·._- 3~64자예요.";
    if ((idCounts.get(v.login_id) ?? 0) > 1) return "같은 아이디가 또 있어요.";
    if (v.homeroom && !homeroomOk(v)) return "담임이면 학년(1~6)과 반(1~50)을 적어 주세요.";
    return undefined;
  };
  const invalid = selected.some((r) => problem(r.row_id));
  const tooMany = selected.length > STAFF_BATCH_MAX;

  const toggleAll = (on: boolean) => {
    if (!preview) return;
    let count = 0;
    setRows((all) => {
      const next = { ...all };
      for (const r of preview.rows) {
        const pick = on && r.selectable && count < STAFF_BATCH_MAX;
        if (pick) count += 1;
        next[r.row_id] = { ...next[r.row_id], checked: pick };
      }
      return next;
    });
  };

  const issue = useCallback(async () => {
    setTouched(true);
    if (!preview || busy || invalid || tooMany || selected.length === 0) return;
    const body: StaffBatchRow[] = selected.map((r) => ({
      row_id: rowKey(r.row_id),
      account: {
        login_id: rows[r.row_id].login_id,
        name: r.name.trim(),
        email: r.email.trim(),
        phone: normalizePhone(r.phone),
        // 담임 직무와 반을 보내면 서버가 학교 역할을 담임으로 정한다.
        ...(rows[r.row_id].homeroom || rows[r.row_id].duties.length
          ? { duty_codes: [...(rows[r.row_id].homeroom ? ["HOMEROOM" as const] : []), ...rows[r.row_id].duties] }
          : {}),
        ...(rows[r.row_id].homeroom ? { grade: Number(rows[r.row_id].grade), class_no: Number(rows[r.row_id].class_no) } : {}),
      },
    }));
    const text = JSON.stringify(body);
    if (attempt.current?.body !== text) attempt.current = { body: text, key: crypto.randomUUID() };
    setBusy("issue");
    setError(null);
    try {
      const data = await issueStaffBatch(body, attempt.current.key);
      setResult(data);
      setStep("done");
      setPreview(null);
      setRows({});
      setFile(null);
      attempt.current = null;
      onIssued();
    } catch (e) {
      setError(describeError(e));
    } finally {
      setBusy(null);
    }
  }, [preview, busy, invalid, tooMany, selected, rows, onIssued]);

  const reset = useCallback(() => {
    setStep("upload");
    setFile(null);
    setFileError(undefined);
    setPreview(null);
    setRows({});
    setResult(null);
    setError(null);
    setTouched(false);
    attempt.current = null;
  }, []);

  return {
    step, file, fileError, choose, runPreview, preview, rows, patch, problem, selected, invalid, tooMany, touched,
    toggleAll, issue, busy, error, result, reset,
  };
}
