"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  attachMeetingPhoto, createMeeting, editMeeting, exportMeeting, finalizeMeeting, getMeeting, getMeetingExports, getMeetings, refreshMaterial,
} from "@/lib/api/endpoints";
import { describeError as describeApiError, type DescribedError } from "@/lib/api/errors";
import { shrinkPhoto } from "@/lib/support/photo";
import { uniqueBy } from "@/lib/api/uniqueBy";
import type {
  Meeting, MeetingCreate, MeetingExport, MeetingExportInput, MeetingFinalize, MeetingSummary,
} from "@/lib/api/types";

type Status = "loading" | "ready" | "error";

const describeError = (e: unknown) =>
  e instanceof Error && e.message === "PHOTO_TOO_LARGE"
    ? { title: "사진이 너무 커요", message: "서버 한도(작은 썸네일 크기)까지 줄이지 못했어요. 더 단순한 사진으로 시도해 주세요." }
    : describeApiError(e, {
    STATE_CONFLICT: { title: "다른 곳에서 먼저 바뀌었어요", message: "회의를 새로 불러온 뒤 다시 시도해 주세요." },
    VERSION_CONFLICT: { title: "다른 곳에서 먼저 바뀌었어요", message: "회의를 새로 불러온 뒤 다시 시도해 주세요." },
  });

/** 사례회의 목록 화면 상태. 만들기에 성공하면 만든 회의를 돌려준다. */
export type StudentFilter = { grade: number; class_no: number; student_no: number; name: string };

export function useMeetingList() {
  const [status, setStatus] = useState<Status>("loading");
  const [meetings, setMeetings] = useState<MeetingSummary[]>([]);
  const [error, setError] = useState<DescribedError | null>(null);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<DescribedError | null>(null);
  const seq = useRef(0);

  /** 학생 필터는 명세상 grade·class_no·student_no·name을 모두 함께 보내야 한다. */
  const filter = useRef<StudentFilter | null>(null);

  const load = useCallback(async (showLoading: boolean) => {
    const id = ++seq.current;
    if (showLoading) {
      setStatus("loading");
      setError(null);
    }
    try {
      const data = await getMeetings(filter.current ?? {});
      if (id !== seq.current) return;
      setMeetings(uniqueBy(data.meetings, (m) => m.id));
      setStatus("ready");
    } catch (e) {
      if (id !== seq.current) return;
      if (showLoading) {
        setStatus("error");
        setError(describeError(e));
      }
    }
  }, []);

  useEffect(() => {
    // 마운트 직후 한 번 불러온다.
    const t = setTimeout(() => load(true), 0);
    return () => {
      clearTimeout(t);
      seq.current += 1;
    };
  }, [load]);

  const create = useCallback(
    async (input: MeetingCreate): Promise<Meeting | null> => {
      if (creating) return null;
      setCreating(true);
      setCreateError(null);
      try {
        const made = await createMeeting(input);
        await load(false);
        return made;
      } catch (e) {
        setCreateError(describeError(e));
        return null;
      } finally {
        setCreating(false);
      }
    },
    [creating, load],
  );

  const applyFilter = useCallback(
    (next: StudentFilter | null) => {
      filter.current = next;
      void load(true);
    },
    [load],
  );

  return { status, meetings, error, reload: () => load(true), applyFilter, create, creating, createError, clearCreateError: () => setCreateError(null) };
}

/**
 * 사례회의 한 건 화면 상태. 수정·자료 갱신·확정은 요청 때 현재 version을 함께 보내고(낙관적 잠금),
 * 응답으로 돌아온 회의로 화면을 바꾼다. 한 번에 하나씩만 실행한다.
 */
export function useMeeting(id: string) {
  const [status, setStatus] = useState<Status>("loading");
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [exports, setExports] = useState<MeetingExport[]>([]);
  const [error, setError] = useState<DescribedError | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<DescribedError | null>(null);
  const seq = useRef(0);

  const load = useCallback(async (showLoading = true) => {
    const n = ++seq.current;
    if (showLoading) {
      setStatus("loading");
      setError(null);
    }
    try {
      const [m, e] = await Promise.all([getMeeting(id), getMeetingExports(id).catch(() => ({ exports: [] as MeetingExport[] }))]);
      if (n !== seq.current) return;
      setMeeting(m);
      setExports(uniqueBy(e.exports, (x) => x.id));
      setStatus("ready");
    } catch (e) {
      if (n !== seq.current) return;
      if (showLoading) {
        setStatus("error");
        setError(describeError(e));
      }
    }
  }, [id]);

  useEffect(() => {
    // 마운트 직후 한 번 불러온다.
    const t = setTimeout(() => load(), 0);
    return () => {
      clearTimeout(t);
      seq.current += 1;
    };
  }, [load]);

  const run = useCallback(
    async (action: (version: number) => Promise<unknown>, apply?: (result: unknown) => void): Promise<boolean> => {
      if (busy || !meeting) return false;
      setBusy(true);
      setActionError(null);
      try {
        const result = await action(meeting.version);
        apply?.(result);
        return true;
      } catch (e) {
        setActionError(describeError(e));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [busy, meeting],
  );

  const applyMeeting = (result: unknown) => setMeeting(result as Meeting);

  return {
    status, meeting, exports, error, busy, actionError,
    reload: () => load(),
    clearActionError: () => setActionError(null),
    edit: (input: { title?: string; notes: string; conclusion: string; support_plan: string }) =>
      run((version) => editMeeting(id, { version, ...input }), applyMeeting),
    refresh: () => run((version) => refreshMaterial(id, version), applyMeeting),
    finalize: (input: Omit<MeetingFinalize, "version">) => run((version) => finalizeMeeting(id, { version, ...input }), applyMeeting),
    /** PDF를 받아 내려받게 하고, 발급 이력을 새로 읽는다. */
    exportMaterial: (input: Omit<MeetingExportInput, "version">) =>
      run(async (version) => {
        const { blob, exportId } = await exportMeeting(id, { version, ...input });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `meeting-${id}${exportId ? `-${exportId}` : ""}.pdf`;
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
        return getMeetingExports(id);
      }, (result) => setExports(uniqueBy((result as { exports: MeetingExport[] }).exports, (x) => x.id))),
    /** 사진을 서버 한도에 맞게 줄여 붙인다. 붙이면 version이 바뀌므로 회의를 조용히 다시 읽는다. */
    attachPhoto: (file: File, caption: string) =>
      run(async (version) => {
        const small = await shrinkPhoto(file);
        if (!small) throw new Error("PHOTO_TOO_LARGE");
        await attachMeetingPhoto(id, { version, mime: small.mime, content_base64: small.base64, ...(caption ? { caption } : {}) });
        await load(false);
      }),
  };
}
