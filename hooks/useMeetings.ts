"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  attachMeetingPhoto, cancelMeetingConvocation, deleteMeeting, editMeeting, exportMeeting, finalizeMeeting, getMeeting, getMeetingConvocation,
  getMeetingExports, getMeetings, getParticipantCandidates, refreshMaterial, saveMeetingConvocation,
} from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/http";
import { describeError as describeApiError, type DescribedError } from "@/lib/api/errors";
import { shrinkPhoto } from "@/lib/support/photo";
import { uniqueBy } from "@/lib/api/uniqueBy";
import { invalidateAfterMeetingFinalized } from "@/lib/query/invalidate";
import { queryKeys } from "@/lib/query/keys";
import type {
  Convocation, ConvocationInput, ConvocationNotice, Meeting, MeetingEdit, MeetingExport, MeetingExportInput, MeetingFinalize, MeetingSummary,
  MeetingParticipant,
  ParticipantCandidatePage,
} from "@/lib/api/types";

const describeError = (e: unknown) =>
  e instanceof Error && e.message === "PHOTO_TOO_LARGE"
    ? { title: "사진이 너무 커요", message: "서버 한도(작은 썸네일 크기)까지 줄이지 못했어요. 더 단순한 사진으로 시도해 주세요." }
    : describeApiError(e, {
    STATE_CONFLICT: { title: "다른 곳에서 먼저 바뀌었어요", message: "회의를 새로 불러온 뒤 다시 시도해 주세요." },
    VERSION_CONFLICT: { title: "다른 곳에서 먼저 바뀌었어요", message: "회의를 새로 불러온 뒤 다시 시도해 주세요." },
  });

/** 소집을 한꺼번에 수십 건 읽어 서버를 몰아붙이지 않도록, 동시에 읽는 개수를 제한한다. */
const POOL = 6;
let running = 0;
const waiting: (() => void)[] = [];
async function pooled<T>(task: () => Promise<T>, signal?: AbortSignal): Promise<T> {
  while (running >= POOL) await new Promise<void>((resolve) => waiting.push(resolve));
  // 기다리는 사이 화면을 떠났다면 요청을 보내지 않는다.
  if (signal?.aborted) {
    waiting.shift()?.();
    throw new DOMException("aborted", "AbortError");
  }
  running += 1;
  try {
    return await task();
  } finally {
    running -= 1;
    waiting.shift()?.();
  }
}

/** 소집 한 건을 읽는다. 404는 "소집 없음"(null)이고, 그 밖의 실패는 오류로 둔다. */
async function readConvocation(id: string, signal?: AbortSignal): Promise<Convocation | null> {
  try {
    return await getMeetingConvocation(id, signal);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

const NO_MEETINGS: MeetingSummary[] = [];
const NO_EXPORTS: MeetingExport[] = [];

/**
 * 사례회의 목록 화면 상태. 회의마다 소집(일시·장소·참석자)을 따로 읽어 오고,
 * 소집이 없는 회의는 null, 아직 못 읽었거나 읽는 중인 회의는 키가 없다. 못 읽은 회의는 failed로 구분한다.
 * 새 회의는 감지 통계에서 학생을 골라 만든다.
 */
export function useMeetingList(supportRequired: boolean | null = null) {
  const client = useQueryClient();
  // supportRequired는 null(전체)이면 생략하고, true·false는 false도 그대로 쿼리에 넣는다.
  const filter = supportRequired === null ? {} : { support_required: supportRequired };
  const query = useQuery({
    queryKey: queryKeys.meetings(filter),
    queryFn: ({ signal }) => getMeetings(filter, signal),
    select: (r) => uniqueBy(r.meetings, (m) => m.id),
  });
  const meetings = query.data ?? NO_MEETINGS;
  // 목록을 먼저 보여 준 뒤 소집을 몇 개씩 나눠 읽는다. 이미 읽은 소집은 캐시에서 바로 쓴다.
  const { convocations, failed } = useQueries({
    queries: meetings.map((m) => ({
      queryKey: queryKeys.convocation(m.id),
      queryFn: ({ signal }: { signal: AbortSignal }) => pooled(() => readConvocation(m.id, signal), signal),
      retry: false,
    })),
    combine: (results) => {
      const convocations: Record<string, Convocation | null> = {};
      const failed: Record<string, true> = {};
      results.forEach((r, i) => {
        const id = meetings[i]?.id;
        if (!id) return;
        if (r.isSuccess) convocations[id] = r.data;
        else if (r.isError) failed[id] = true;
      });
      return { convocations, failed };
    },
  });

  const retryConvocation = useCallback((meetingId: string) => client.refetchQueries({ queryKey: queryKeys.convocation(meetingId) }), [client]);
  const error = useMemo(() => (query.isError ? describeError(query.error) : null), [query.isError, query.error]);
  // 직접 다시 불러올 때는 소집도 새로 읽는다.
  const reload = useCallback(
    () => Promise.all([client.invalidateQueries({ queryKey: queryKeys.meetingsAll }), client.invalidateQueries({ queryKey: queryKeys.convocationAll })]),
    [client],
  );

  // 삭제(확정 회의는 목록에서 숨김). 끝나면 회의 목록·소집·감지 학생(검토 후보)을 다시 읽는다.
  const [removing, setRemoving] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState<DescribedError | null>(null);
  const remove = useCallback(async (m: MeetingSummary): Promise<boolean> => {
    setRemoving(m.id);
    setRemoveError(null);
    try {
      await deleteMeeting(m.id, m.version, convocations[m.id]?.version ?? 0);
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.meetingsAll }),
        client.invalidateQueries({ queryKey: queryKeys.convocationAll }),
        client.invalidateQueries({ queryKey: queryKeys.meetingCandidates }),
      ]);
      return true;
    } catch (e) {
      setRemoveError(describeApiError(e));
      // 버전이 달라졌을 수 있으니 최신 상태를 다시 읽는다.
      void reload();
      return false;
    } finally {
      setRemoving(null);
    }
  }, [client, convocations, reload]);

  return { query, meetings, convocations, failed, retryConvocation, error, reload, remove, removing, removeError };
}

/**
 * 회의 소집 한 건. 일정·장소·참석자를 저장하면 참석자에게 알림이 가고,
 * 같은 내용을 다시 저장해도 같은 멱등 키를 써서 알림이 또 가지 않는다. 소집이 없으면 convocation은 null이다.
 */
export function useConvocation(id: string) {
  const client = useQueryClient();
  // 목록 화면과 같은 캐시를 쓴다. 소집이 없으면(404) data는 null이다.
  const query = useQuery({ queryKey: queryKeys.convocation(id), queryFn: ({ signal }) => readConvocation(id, signal) });
  const convocation = query.data ?? null;
  const error = useMemo(() => (query.isError ? describeError(query.error) : null), [query.isError, query.error]);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<DescribedError | null>(null);
  const [notice, setNotice] = useState<ConvocationNotice | null>(null);
  const keyed = useRef<{ body: string; key: string } | null>(null);
  // 저장·취소 결과는 알림이라, 새 소집 version은 다시 읽어서 받는다.
  const refetchConvocation = useCallback(() => client.fetchQuery({ queryKey: queryKeys.convocation(id), queryFn: ({ signal }) => readConvocation(id, signal), staleTime: 0 }), [client, id]);

  const save = useCallback(
    async (input: Omit<ConvocationInput, "version">): Promise<boolean> => {
      if (busy) return false;
      setBusy(true);
      setActionError(null);
      const body = JSON.stringify(input) + `@${convocation?.version ?? 0}`;
      const key = keyed.current?.body === body ? keyed.current.key : crypto.randomUUID();
      keyed.current = { body, key };
      try {
        const result = await saveMeetingConvocation(id, { version: convocation?.version ?? 0, ...input }, key);
        setNotice(result);
        await refetchConvocation();
        return true;
      } catch (e) {
        setActionError(describeError(e));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [busy, convocation, id, refetchConvocation],
  );

  const cancel = useCallback(async (): Promise<boolean> => {
    if (busy || !convocation) return false;
    setBusy(true);
    setActionError(null);
    try {
      setNotice(await cancelMeetingConvocation(id, convocation.version, crypto.randomUUID()));
      await refetchConvocation();
      return true;
    } catch (e) {
      setActionError(describeError(e));
      return false;
    } finally {
      setBusy(false);
    }
  }, [busy, convocation, id, refetchConvocation]);

  return { query, convocation, error, busy, actionError, notice, save, cancel, clearNotice: () => setNotice(null) };
}

/** 회의에 부를 수 있는 교직원(같은 학교에서 회의 열람 권한이 있는 활성 계정). 100명씩 이어서 읽는다. */
export function useParticipantCandidates() {
  return useQuery({
    queryKey: queryKeys.participantCandidates,
    queryFn: async ({ signal }): Promise<MeetingParticipant[]> => {
      const all: MeetingParticipant[] = [];
      let after: string | null = null;
      for (let i = 0; i < 10; i += 1) {
        const page: ParticipantCandidatePage = await getParticipantCandidates(after, signal);
        all.push(...page.candidates);
        if (!page.next_cursor || page.next_cursor === after) break;
        after = page.next_cursor;
      }
      return [...new Map(all.map((p) => [p.user_id, p])).values()];
    },
  });
}

/**
 * 사례회의 한 건 화면 상태. 수정·자료 갱신·확정은 요청 때 현재 version을 함께 보내고(낙관적 잠금),
 * 응답으로 돌아온 회의로 화면을 바꾼다. 한 번에 하나씩만 실행한다.
 */
export function useMeeting(id: string) {
  const client = useQueryClient();
  // 회의는 version으로 낙관적 잠금을 하므로, 화면을 열 때마다 새로 읽고 닫으면 캐시를 버린다(낡은 version으로 저장하는 일을 막는다).
  const query = useQuery({ queryKey: queryKeys.meeting(id), queryFn: ({ signal }) => getMeeting(id, signal), staleTime: 0, gcTime: 0 });
  // 발급 이력은 못 읽어도 회의는 보인다.
  const exportsQuery = useQuery({
    queryKey: queryKeys.meetingExports(id),
    queryFn: ({ signal }) => getMeetingExports(id, signal).catch(() => ({ exports: [] as MeetingExport[] })),
    select: (r) => uniqueBy(r.exports, (x) => x.id),
    staleTime: 0,
    gcTime: 0,
  });
  const meeting = query.data ?? null;
  const exports = exportsQuery.data ?? NO_EXPORTS;
  // 이미 받아 둔 회의는 조용한 재조회가 실패해도 그대로 둔다. 처음부터 못 읽었을 때만 오류로 본다.
  const error = useMemo(() => (query.isError && query.data === undefined ? describeError(query.error) : null), [query.isError, query.data, query.error]);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<DescribedError | null>(null);
  // 결정 기록 저장에서 의견만 저장되고 확정이 실패한 상태(새 버전은 이미 화면에 반영됨).
  const [opinionSaved, setOpinionSaved] = useState(false);

  const setMeeting = useCallback((m: Meeting) => client.setQueryData(queryKeys.meeting(id), m), [client, id]);
  const setExports = useCallback((list: MeetingExport[]) => client.setQueryData(queryKeys.meetingExports(id), { exports: list }), [client, id]);
  /** 화면을 비우지 않고 회의와 발급 이력을 조용히 다시 읽는다. */
  const reloadQuietly = useCallback(
    () => Promise.all([client.invalidateQueries({ queryKey: queryKeys.meeting(id) }), client.invalidateQueries({ queryKey: queryKeys.meetingExports(id) })]),
    [client, id],
  );

  const run = useCallback(
    async (action: (version: number) => Promise<unknown>, apply?: (result: unknown) => void): Promise<boolean> => {
      if (busy || !meeting) return false;
      setBusy(true);
      setActionError(null);
      setOpinionSaved(false);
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

  const applyMeeting = (result: unknown) => void setMeeting(result as Meeting);

  return {
    query, meeting, exports, error, busy, actionError, opinionSaved,
    reload: () => reloadQuietly(),
    clearActionError: () => setActionError(null),
    edit: (input: Omit<MeetingEdit, "version">) =>
      run((version) => editMeeting(id, { version, ...input }), applyMeeting),
    refresh: () => run((version) => refreshMaterial(id, version), applyMeeting),
    /** 결정 기록 저장: 의견을 먼저 저장하고(version이 바뀜), 바뀐 version으로 확정까지 한 번에 한다. */
    decide: (input: { notes: string; conclusion: string; support_level: MeetingFinalize["support_level"]; application_form?: MeetingEdit["application_form"] }) =>
      run(async (version) => {
        const { support_level, ...opinion } = input;
        const saved = await editMeeting(id, { version, ...opinion, support_level });
        // 의견은 이미 서버에 저장됐다. 확정이 실패해도 화면이 새 버전을 들고 있게 먼저 반영한다.
        setMeeting(saved);
        setOpinionSaved(true);
        const finalized = await finalizeMeeting(id, {
          version: saved.version,
          support_level,
          conclusion: opinion.conclusion,
          // 신청서·메모·결정은 서버가 한 트랜잭션으로 저장한다. 이미 저장한 값을 다시 보내도 같다.
          notes: opinion.notes,
          application_form: opinion.application_form,
        });
        setOpinionSaved(false);
        void invalidateAfterMeetingFinalized(client);
        return finalized;
      }, applyMeeting),
    /**
     * 의뢰서를 전송한 직후 회의를 종료(결정 저장 + 확정)한다. 호출 시점의 화면 version이 낡았을 수 있어
     * (전송 전 임시 저장으로 version이 바뀐다) 서버의 최신 회의를 다시 읽어 그 version으로 진행한다.
     */
    endAfterReferral: async (input: { notes: string; conclusion: string; support_level: MeetingFinalize["support_level"]; application_form?: MeetingEdit["application_form"] }): Promise<boolean> => {
      setBusy(true);
      setActionError(null);
      try {
        const latest = await getMeeting(id);
        if (latest.state === "FINALIZED") {
          setMeeting(latest);
          return true;
        }
        const { support_level, ...opinion } = input;
        const saved = await editMeeting(id, { version: latest.version, ...opinion, support_level });
        setMeeting(saved);
        const finalized = await finalizeMeeting(id, { version: saved.version, support_level, conclusion: opinion.conclusion, notes: opinion.notes, application_form: opinion.application_form });
        void invalidateAfterMeetingFinalized(client);
        setMeeting(finalized);
        return true;
      } catch (e) {
        setActionError(describeError(e));
        // 일부만 반영됐을 수 있으니 최신 상태를 다시 읽어 둔다.
        await reloadQuietly();
        return false;
      } finally {
        setBusy(false);
      }
    },
    finalize: (input: Omit<MeetingFinalize, "version">) =>
      run(async (version) => {
        const finalized = await finalizeMeeting(id, { version, ...input });
        void invalidateAfterMeetingFinalized(client);
        return finalized;
      }, applyMeeting),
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
        await reloadQuietly();
      }),
  };
}
