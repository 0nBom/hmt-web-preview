"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  attachMeetingPhoto, cancelMeetingConvocation, editMeeting, exportMeeting, finalizeMeeting, getMeeting, getMeetingConvocation,
  getMeetingExports, getMeetings, getParticipantCandidates, refreshMaterial, saveMeetingConvocation,
} from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/http";
import { describeError as describeApiError, type DescribedError } from "@/lib/api/errors";
import { shrinkPhoto } from "@/lib/support/photo";
import { uniqueBy } from "@/lib/api/uniqueBy";
import { markCandidatesStale } from "@/lib/support/stale";
import type {
  Convocation, ConvocationInput, ConvocationNotice, Meeting, MeetingEdit, MeetingExport, MeetingExportInput, MeetingFinalize, MeetingSummary,
  MeetingParticipant,
  ParticipantCandidatePage,
} from "@/lib/api/types";

type Status = "loading" | "ready" | "error";

const describeError = (e: unknown) =>
  e instanceof Error && e.message === "PHOTO_TOO_LARGE"
    ? { title: "사진이 너무 커요", message: "서버 한도(작은 썸네일 크기)까지 줄이지 못했어요. 더 단순한 사진으로 시도해 주세요." }
    : describeApiError(e, {
    STATE_CONFLICT: { title: "다른 곳에서 먼저 바뀌었어요", message: "회의를 새로 불러온 뒤 다시 시도해 주세요." },
    VERSION_CONFLICT: { title: "다른 곳에서 먼저 바뀌었어요", message: "회의를 새로 불러온 뒤 다시 시도해 주세요." },
  });

const POOL = 6;

/**
 * 사례회의 목록 화면 상태. 회의마다 소집(일시·장소·참석자)을 따로 읽어 오고,
 * 소집이 없거나 못 읽는 회의는 null로 둔다. 새 회의는 감지 통계에서 학생을 골라 만든다.
 */
export function useMeetingList(supportRequired: boolean | null = null) {
  const [status, setStatus] = useState<Status>("loading");
  const [meetings, setMeetings] = useState<MeetingSummary[]>([]);
  const [convocations, setConvocations] = useState<Record<string, Convocation | null>>({});
  // 소집을 읽지 못한 회의. 소집이 아직 없는 회의(null)와 구분해 그 회의만 다시 읽게 한다.
  const [failed, setFailed] = useState<Record<string, true>>({});
  const [error, setError] = useState<DescribedError | null>(null);
  const seq = useRef(0);

  /** 소집 한 건을 읽는다. 404는 "소집 없음"(null), 그 밖의 실패는 failed로 표시한다. */
  const readConvocation = useCallback(async (run: number, meetingId: string) => {
    let found: Convocation | null | "failed";
    try {
      found = await getMeetingConvocation(meetingId);
    } catch (e) {
      found = e instanceof ApiError && e.status === 404 ? null : "failed";
    }
    if (run !== seq.current) return;
    if (found === "failed") {
      setFailed((f) => ({ ...f, [meetingId]: true }));
      return;
    }
    setFailed((f) => {
      if (!f[meetingId]) return f;
      const rest = { ...f };
      delete rest[meetingId];
      return rest;
    });
    known.current.set(meetingId, found);
    setConvocations((c) => ({ ...c, [meetingId]: found }));
  }, []);

  const retryConvocation = useCallback((meetingId: string) => readConvocation(seq.current, meetingId), [readConvocation]);

  // 지원 여부 필터가 바뀌면 목록만 다시 받는다. 이미 읽은 소집은 그대로 두고 새로 보이는 회의만 읽는다.
  const known = useRef(new Map<string, Convocation | null>());
  const load = useCallback(async (fresh = false) => {
    const id = ++seq.current;
    if (fresh) known.current.clear();
    setStatus("loading");
    setError(null);
    try {
      // supportRequired는 null(전체)이면 생략하고, true·false는 false도 그대로 쿼리에 넣는다.
      const list = uniqueBy((await getMeetings(supportRequired === null ? {} : { support_required: supportRequired })).meetings, (m) => m.id);
      if (id !== seq.current) return;
      setMeetings(list);
      setFailed({});
      setStatus("ready");
      const pending = list.filter((m) => !known.current.has(m.id));
      setConvocations(Object.fromEntries(list.filter((m) => known.current.has(m.id)).map((m) => [m.id, known.current.get(m.id) ?? null])));
      // 소집은 목록을 먼저 보여 준 뒤 몇 개씩 나눠 읽는다.
      let next = 0;
      const worker = async () => {
        while (next < pending.length) {
          const meeting = pending[next++];
          await readConvocation(id, meeting.id);
        }
      };
      await Promise.all(Array.from({ length: Math.min(POOL, pending.length) }, worker));
    } catch (e) {
      if (id !== seq.current) return;
      setStatus("error");
      setError(describeError(e));
    }
  }, [readConvocation, supportRequired]);

  useEffect(() => {
    // 마운트 직후, 그리고 지원 여부 필터가 바뀔 때 불러온다.
    const t = setTimeout(() => void load(), 0);
    return () => {
      clearTimeout(t);
      seq.current += 1;
    };
  }, [load]);

  // 직접 다시 불러올 때는 소집도 새로 읽는다.
  const reload = useCallback(() => load(true), [load]);

  return { status, meetings, convocations, failed, retryConvocation, error, reload };
}

/**
 * 회의 소집 한 건. 일정·장소·참석자를 저장하면 참석자에게 알림이 가고,
 * 같은 내용을 다시 저장해도 같은 멱등 키를 써서 알림이 또 가지 않는다. 소집이 없으면 convocation은 null이다.
 */
export function useConvocation(id: string) {
  const [status, setStatus] = useState<Status>("loading");
  const [convocation, setConvocation] = useState<Convocation | null>(null);
  const [error, setError] = useState<DescribedError | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<DescribedError | null>(null);
  const [notice, setNotice] = useState<ConvocationNotice | null>(null);
  const keyed = useRef<{ body: string; key: string } | null>(null);
  // 값이 바뀌면 소집 정보를 다시 불러온다(다시 시도 버튼).
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => {
    setStatus("loading");
    setError(null);
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => {
      getMeetingConvocation(id).then(
        (c) => {
          if (!alive) return;
          setConvocation(c);
          setStatus("ready");
        },
        (e: unknown) => {
          if (!alive) return;
          if (e instanceof ApiError && e.status === 404) {
            setConvocation(null);
            setStatus("ready");
            return;
          }
          setStatus("error");
          setError(describeError(e));
        },
      );
    }, 0);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [id, attempt]);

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
        // 저장 결과는 알림이라, 새 소집 version은 다시 읽어서 받는다.
        setConvocation(await getMeetingConvocation(id));
        return true;
      } catch (e) {
        setActionError(describeError(e));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [busy, convocation, id],
  );

  const cancel = useCallback(async (): Promise<boolean> => {
    if (busy || !convocation) return false;
    setBusy(true);
    setActionError(null);
    try {
      setNotice(await cancelMeetingConvocation(id, convocation.version, crypto.randomUUID()));
      setConvocation(await getMeetingConvocation(id));
      return true;
    } catch (e) {
      setActionError(describeError(e));
      return false;
    } finally {
      setBusy(false);
    }
  }, [busy, convocation, id]);

  return { status, convocation, error, busy, actionError, notice, save, cancel, reload, clearNotice: () => setNotice(null) };
}

/** 회의에 부를 수 있는 교직원(같은 학교에서 회의 열람 권한이 있는 활성 계정). 100명씩 이어서 읽는다. */
export function useParticipantCandidates() {
  const [people, setPeople] = useState<MeetingParticipant[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  useEffect(() => {
    let alive = true;
    const t = setTimeout(async () => {
      try {
        const all: MeetingParticipant[] = [];
        let after: string | null = null;
        for (let i = 0; i < 10; i += 1) {
          const page: ParticipantCandidatePage = await getParticipantCandidates(after);
          all.push(...page.candidates);
          if (!page.next_cursor || page.next_cursor === after) break;
          after = page.next_cursor;
        }
        if (!alive) return;
        setPeople([...new Map(all.map((p) => [p.user_id, p])).values()]);
        setStatus("ready");
      } catch {
        if (alive) setStatus("error");
      }
    }, 0);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, []);
  return { people, status };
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
  // 결정 기록 저장에서 의견만 저장되고 확정이 실패한 상태(새 버전은 이미 화면에 반영됨).
  const [opinionSaved, setOpinionSaved] = useState(false);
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

  const applyMeeting = (result: unknown) => setMeeting(result as Meeting);

  return {
    status, meeting, exports, error, busy, actionError, opinionSaved,
    reload: () => load(),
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
        markCandidatesStale();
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
        markCandidatesStale();
        setMeeting(finalized);
        return true;
      } catch (e) {
        setActionError(describeError(e));
        // 일부만 반영됐을 수 있으니 최신 상태를 다시 읽어 둔다.
        await load(false);
        return false;
      } finally {
        setBusy(false);
      }
    },
    finalize: (input: Omit<MeetingFinalize, "version">) =>
      run(async (version) => {
        const finalized = await finalizeMeeting(id, { version, ...input });
        markCandidatesStale();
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
        await load(false);
      }),
  };
}
