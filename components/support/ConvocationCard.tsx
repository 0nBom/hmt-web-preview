"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Notice } from "@/components/ui/Notice";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useConvocation, useParticipantCandidates } from "@/hooks/useMeetings";
import { startMeeting } from "@/lib/api/endpoints";
import { describeError } from "@/lib/api/errors";
import { toast } from "@/lib/ui/toast";
import { participantLabel } from "@/lib/support/participants";
import type { Convocation, MeetingParticipant } from "@/lib/api/types";

const NO_PEOPLE: MeetingParticipant[] = [];
import { fromLocalInput, longDate, toLocalInput } from "@/lib/support/derive";
import { LoadingBlock } from "@/components/ui/Skeleton";
import { ToastOnChange } from "@/components/ui/ToastOnChange";

const DURATIONS = [30, 60, 90, 120];
const field =
  "h-10 w-full rounded-[9px] border border-line bg-surface px-2.5 text-sm text-ink placeholder:text-placeholder focus-visible:outline-2 focus-visible:outline-brand disabled:bg-canvas";

/**
 * 회의 설정(일시·장소·참석자)과 소집 알림. 회의를 시작할 때 저장되며, 처음이면 참석자에게 소집이, 이미 소집한 회의는 변경 알림이 간다.
 * 가운데 칸(middle)에는 자료에 넣을 내용 같은 다른 카드를 끼워 넣을 수 있다.
 * saveBeforeStart가 켜져 있으면 [시작] 버튼이 바뀐 일정·참석자를 먼저 저장(소집·변경 알림)하고 나서 이동한다. 알림만 따로 보내는 버튼은 없다.
 */
/** finished: 종료(확정)된 회의. [회의 시작]은 눌리지 않고, 결정 기록은 startHref 링크로 계속 열어 볼 수 있다. */
export function ConvocationCard({ id, startHref, startLabel, saveBeforeStart = false, finished = false, canConvene = true, middle }: { id: string; canConvene?: boolean; startHref: string; startLabel: string; saveBeforeStart?: boolean; finished?: boolean; middle?: ReactNode }) {
  const c = useConvocation(id);
  // 소집 권한이 없으면 일정·참석자 저장, 취소, 회의 시작 동작을 모두 숨긴다.
  if (!canConvene) return <>{middle}<Notice title="소집 권한이 없어요">회의 소집·일정 변경·시작은 학교 관리자가 소집 권한을 준 직무만 할 수 있어요.</Notice></>;
  if (c.query.isPending) return <LoadingBlock label="회의 설정을 불러오는 중이에요" variant="form" />;
  if (c.error) {
    return (
      <div className="space-y-3">
        <Notice tone="error" title={c.error.title}>{c.error.message}</Notice>
        <Button onClick={() => void c.query.refetch()}>다시 시도</Button>
      </div>
    );
  }
  return <Form key={c.convocation?.version ?? 0} id={id} c={c} startHref={startHref} startLabel={startLabel} saveBeforeStart={saveBeforeStart} finished={finished} middle={middle} />;
}

function Form({ id, c, startHref, startLabel, saveBeforeStart, finished, middle }: { id: string; c: ReturnType<typeof useConvocation>; startHref: string; startLabel: string; saveBeforeStart: boolean; finished: boolean; middle?: ReactNode }) {
  const router = useRouter();
  const current = c.convocation;
  const candidates = useParticipantCandidates();
  const [startsAt, setStartsAt] = useState(current ? toLocalInput(current.starts_at) : "");
  const [location, setLocation] = useState(current?.location ?? "");
  const [minutes, setMinutes] = useState(() => (current ? Math.max(5, Math.round((Date.parse(current.ends_at) - Date.parse(current.starts_at)) / 60000)) : 60));
  const [picked, setPicked] = useState<string[]>(current?.participant_ids ?? []);
  const [touched, setTouched] = useState(false);

  // 후보 목록을 먼저 쓰고, 후보에서 빠졌지만 이미 소집된 참석자는 소집 내역의 정보로 채운다.
  const people0 = candidates.data ?? NO_PEOPLE;
  const known = new Map([...(current?.participants ?? []), ...people0].map((p) => [p.user_id, p]));
  const people = [...new Set([...picked, ...people0.map((p) => p.user_id)])];
  const startIso = fromLocalInput(startsAt);
  const errors = {
    startsAt: startIso ? undefined : "일시를 골라 주세요.",
    location: location.trim() ? undefined : "장소를 적어 주세요.",
    participants: picked.length > 0 ? undefined : "참석자를 한 명 이상 골라 주세요.",
  };
  const cancelled = current?.state === "CANCELLED";

  const input = () => ({
    starts_at: startIso ?? "",
    ends_at: new Date(Date.parse(startIso ?? "") + minutes * 60_000).toISOString(),
    location: location.trim(),
    participant_ids: picked,
  });
  const send = async () => {
    setTouched(true);
    if (!startIso || errors.location || errors.participants) return false;
    return c.save(input());
  };
  /** 저장된 소집과 화면의 일정·장소·시간·참석자가 같은지 */
  const unchanged = Boolean(current)
    && startIso !== null && Date.parse(current!.starts_at) === Date.parse(startIso)
    && Date.parse(current!.ends_at) === Date.parse(input().ends_at)
    && current!.location === location.trim()
    && current!.participant_ids.length === picked.length
    && current!.participant_ids.every((x) => picked.includes(x));
  const blank = !current && !startsAt && !location.trim() && picked.length === 0;

  /**
   * [회의 시작]: 일정을 정해 둔 회의는 바뀐 일정·참석자를 먼저 저장한 뒤 진행 화면으로 간다(저장하면 참석자에게 알림이 간다).
   * 저장된 것과 같으면 다시 저장하지 않고, 일정을 아직 하나도 정하지 않았으면 저장 없이 바로 간다.
   * 저장이 실패하면(필수 항목 누락, 지난 시각 등) 이동하지 않고 오류를 보여 준다.
   */
  const [starting, setStarting] = useState(false);
  const start = async () => {
    if (starting) return;
    if (saveBeforeStart && !blank && !unchanged && !(await send())) return;
    // 일정 저장이 끝나면 서버에 회의 시작을 알린다. 서버가 시작 시각을 기록하고 교내 신청서를 채워 두며, 진행 화면이 그 신청서를 보여 준다.
    setStarting(true);
    try {
      await startMeeting(id);
      router.push(startHref);
    } catch (e) {
      const d = describeError(e, { STATE_CONFLICT: { title: "회의를 시작할 수 없어요", message: "이미 종료했거나 취소된 일정이에요. 회의자료를 새로 불러온 뒤 확인해 주세요." } });
      toast.error(d.title, d.message);
    } finally {
      setStarting(false);
    }
  };

  return (
    <>
      <Card className="p-[18px]">
        <h2 className="text-base font-semibold text-ink">회의 설정</h2>
        {/* 확정된 회의는 저장할 방법이 없으니 고칠 수 없게 둔다. */}
        <fieldset disabled={!saveBeforeStart} className="mt-3 min-w-0 space-y-3.5 border-0 p-0">
          <div>
            <label htmlFor="mc-when" className="mb-1.5 block text-[13px] text-ink-2">일시</label>
            <input id="mc-when" type="datetime-local" className={field} value={startsAt} onChange={(e) => setStartsAt(e.target.value)} aria-invalid={touched && errors.startsAt ? true : undefined} />
            {touched && errors.startsAt ? <p className="mt-1 text-xs text-danger">{errors.startsAt}</p> : null}
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_96px] gap-2">
            <div>
              <label htmlFor="mc-where" className="mb-1.5 block text-[13px] text-ink-2">장소</label>
              <input id="mc-where" className={field} maxLength={200} value={location} onChange={(e) => setLocation(e.target.value)} aria-invalid={touched && errors.location ? true : undefined} />
              {touched && errors.location ? <p className="mt-1 text-xs text-danger">{errors.location}</p> : null}
            </div>
            <div>
              <label htmlFor="mc-min" className="mb-1.5 block text-[13px] text-ink-2">시간</label>
              <select id="mc-min" className={field} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
                {[...new Set([...DURATIONS, minutes])].sort((a, b) => a - b).map((m) => (
                  <option key={m} value={m}>{m}분</option>
                ))}
              </select>
            </div>
          </div>
          <fieldset>
            <legend className="mb-1.5 text-[13px] text-ink-2">참석자</legend>
            {candidates.isPending ? <p role="status" className="text-xs text-muted">참석 후보를 불러오는 중이에요…</p> : null}
            {candidates.isError ? <p className="text-xs text-muted">참석 후보를 불러오지 못했어요.</p> : null}
            <div className="flex flex-wrap gap-2">
              {people.map((p) => {
                const on = picked.includes(p);
                return (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setPicked((list) => (on ? list.filter((x) => x !== p) : [...list, p]))}
                    className={`h-[34px] rounded-full border px-3.5 text-[13px] text-ink focus-visible:outline-2 focus-visible:outline-brand ${
                      on ? "border-2 border-brand bg-brand-soft" : "border-line bg-surface hover:bg-canvas"
                    }`}
                  >
                    {known.has(p) ? participantLabel(known.get(p)!) : "교직원"}
                  </button>
                );
              })}
            </div>
            {touched && errors.participants ? <p className="mt-1 text-xs text-danger">{errors.participants}</p> : null}
          </fieldset>
        </fieldset>
        {current ? (
          <p className="mt-3 text-xs text-muted">
            {cancelled ? "소집이 취소됐어요." : `소집함 · ${longDate(current.starts_at)} · 참석자 ${current.participant_ids.length}명`}
          </p>
        ) : null}
      </Card>

      {middle}

      {finished ? (
        <>
          <button
            type="button"
            disabled
            title="종료된 회의는 다시 시작할 수 없어요"
            className="flex h-[50px] items-center justify-center rounded-xl bg-brand text-[15px] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            회의 시작
          </button>
          <p className="-mt-1 text-center text-xs leading-[18px] text-muted">종료된 회의라 다시 시작할 수 없어요. 저장된 기록은 계속 볼 수 있어요.</p>
          <Link href={startHref} className="flex h-[46px] items-center justify-center rounded-xl border border-brand text-sm font-semibold text-brand hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
            {startLabel}
          </Link>
        </>
      ) : (
      <button
        type="button"
        disabled={c.busy || starting}
        onClick={() => void start()}
        className="flex h-[50px] items-center justify-center rounded-xl bg-brand text-[15px] font-semibold text-white hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
      >
        {c.busy ? "저장하는 중…" : starting ? "시작하는 중…" : startLabel}
      </button>
      )}
      {saveBeforeStart ? (
        <p className="-mt-1 text-center text-xs leading-[18px] text-muted">
          새로 정하거나 바꾼 일정·참석자는 회의를 시작할 때 저장되고, 참석자에게 알림이 가요.
        </p>
      ) : null}
      {!finished && current && !cancelled ? (
        <Button className="w-full" disabled={c.busy} onClick={() => void c.cancel()}>소집 취소</Button>
      ) : null}
      <ToastOnChange tone="error" value={c.actionError} />
      <ToastOnChange
        tone="success"
        value={c.notice}
        format={(n) => ({
          title: n.kind === "CANCELLED" ? "소집을 취소했어요" : n.kind === "UPDATED" ? "변경 알림을 보냈어요" : "회의 알림을 보냈어요",
          message: `참석자 ${n.recipient_count}명에게 ${n.kind === "CANCELLED" ? "취소 안내가" : "알림이"} 갔어요.`,
        })}
      />
    </>
  );
}

export type { Convocation };
