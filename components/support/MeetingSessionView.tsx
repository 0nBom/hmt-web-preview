"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { useConvocation, useMeeting } from "@/hooks/useMeetings";
import { toast } from "@/lib/ui/toast";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { participantLabel } from "@/lib/support/participants";
import type { ApplicationFields, Meeting, SupportLevel } from "@/lib/api/types";
import { longDate } from "@/lib/support/derive";
import {
  STAGES, conclusionOf, parseConclusion, type Stage,
} from "@/lib/support/plan";
import { ApplicationFormCard, applicationPayload } from "./ApplicationFormCard";
import { MeetingReferral } from "./MeetingReferral";
import { useSupportPaths } from "./useSupportPaths";
import { LoadingBlock } from "@/components/ui/Skeleton";

const label = "mb-2 block text-sm font-semibold text-ink";

/** 회의를 마치며 남기는 결정 기록 화면. 결정은 서버의 결론·지원 계획·메모 칸에 저장하고, 확정하면 더 고칠 수 없다. */
export function MeetingSessionView({ id }: { id: string }) {
  const s = useMeeting(id);
  const paths = useSupportPaths();
  return (
    <>
      <p className="text-[13px]">
        <Link href={paths.meetings} className="font-semibold text-brand underline-offset-2 hover:underline">← 사례회의 목록</Link>
      </p>
      {s.query.isPending ? <LoadingBlock label="회의를 불러오는 중이에요" variant="list" /> : null}
      {s.error ? (
        <div className="space-y-3">
          <Notice tone="error" title={s.error.title}>{s.error.message}</Notice>
          <Button onClick={() => void s.reload()}>다시 시도</Button>
        </div>
      ) : null}
      {s.query.isSuccess && s.meeting?.id === id ? <Body key={id} s={s} meeting={s.meeting} /> : null}
    </>
  );
}

const levelOf = (need: boolean, stage: Stage | null): SupportLevel => (need ? (stage ?? "TARGETED") : "MONITOR");

function Body({ s, meeting }: { s: ReturnType<typeof useMeeting>; meeting: Meeting }) {
  const paths = useSupportPaths();
  const conv = useConvocation(meeting.id);
  const ended = meeting.state === "ENDED";
  const done = meeting.state !== "DRAFT";

  const saved = parseConclusion(meeting.conclusion);
  const fromLevel = meeting.support_level;
  const [need, setNeed] = useState<boolean | null>(
    fromLevel ? fromLevel !== "MONITOR" && fromLevel !== "NONE" : saved.need,
  );
  const [stage, setStage] = useState<Stage | null>(
    fromLevel === "UNIVERSAL" || fromLevel === "TARGETED" || fromLevel === "INTENSIVE" ? fromLevel : saved.stage,
  );
  const [notes, setNotes] = useState(meeting.notes);
  const [problem, setProblem] = useState<string | null>(null);
  const [referralBusy, setReferralBusy] = useState(false);
  // 회의 시작 때 서버가 채워 준 교내 신청서(없을 수 있다). 입력한 칸은 임시 저장·종료 때 결정 기록과 함께 저장한다.
  const [application, setApplication] = useState<ApplicationFields | null>(meeting.application_form?.fields ?? null);
  const applicationForm = application ? applicationPayload(application) : undefined;
  // 서버에 저장하지 않은 수정이 있으면 새로고침·탭 닫기 전에 경고한다.
  const [dirty, setDirty] = useState(false);
  useUnsavedGuard(dirty && !done);
  const { confirm, dialog } = useConfirm();

  // 진행 중 표시의 경과 시간: 현재 시각은 렌더가 아니라 이펙트에서만 읽는다.
  const [elapsed, setElapsed] = useState<number | null>(null);
  const startsAt = conv.convocation?.starts_at;
  const endsAt = conv.convocation?.ends_at;
  useEffect(() => {
    if (!startsAt || !endsAt) return;
    // 예정 시간 안일 때만 경과 시간을 보여 준다(시작 전이거나 이미 지났으면 그냥 '진행 중').
    const tick = () => {
      const now = Date.now();
      setElapsed(now >= Date.parse(startsAt) && now <= Date.parse(endsAt) ? Math.floor((now - Date.parse(startsAt)) / 60_000) : null);
    };
    tick();
    const t = setInterval(tick, 30_000);
    return () => clearInterval(t);
  }, [startsAt, endsAt]);

  const edited = (fn: () => void) => () => {
    setDirty(true);
    setProblem(null);
    fn();
  };

  const conclusion = need === null ? "" : conclusionOf(need, stage);

  const saveDecision = () => s.edit({ notes, conclusion, support_level: need === false ? "MONITOR" : stage && need ? stage : null, application_form: applicationForm });
  const temporarySave = async () => {
    if (await saveDecision()) {
      setDirty(false);
      toast.success("임시 저장했어요", "결정 기록을 서버에 저장했어요. 회의는 아직 확정되지 않았어요.");
    }
  };

  const finish = async () => {
    if (need === null) return setProblem("지원이 필요한지 먼저 골라 주세요.");
    if (need && !stage) return setProblem("지원 단계를 골라 주세요.");
    const ok = await confirm({
      title: "회의를 확정할까요?",
      message: "확정하면 결정 기록과 회의자료를 더 고치거나 다시 만들 수 없어요.",
      confirmLabel: "확정",
    });
    if (!ok) return;
    await s.decide({ notes, conclusion: conclusionOf(need, stage), support_level: levelOf(need, stage), application_form: applicationForm });
  };

  const c = conv.convocation;
  const who = c && c.participant_ids.length ? ` · 참석 ${(c.participants ?? []).map(participantLabel).join(", ") || `${c.participant_ids.length}명`}` : "";
  const sub = c ? `${longDate(c.starts_at)} · ${c.location}${who}` : done ? "일정 미정" : "아직 일정이 없어요. 회의자료 화면에서 일시·장소·참석자를 정할 수 있어요.";
  const live = !done && c?.state === "SCHEDULED" && elapsed !== null;

  return (
    <>
      {dialog}
      <span className="wide-page hidden" aria-hidden />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[26px] font-bold leading-9 text-ink">{meeting.title}</h1>
          <p className="text-sm leading-5 text-muted">{sub}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`inline-flex h-[30px] items-center gap-2 rounded-full px-3 text-[13px] font-bold ${done ? "bg-brand-soft text-brand-dark" : "bg-danger-soft text-danger"}`}>
            <span aria-hidden className={`size-2 rounded-full ${done ? "bg-brand" : "bg-crimson"}`} />
            {ended ? "종료" : done ? "확정" : live ? `진행 중 · ${elapsed}분` : "진행 중"}
          </span>
          <Link href={paths.meeting(meeting.id)} className="inline-flex h-[42px] items-center rounded-[10px] border border-line bg-surface px-3.5 text-[13px] text-ink hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand">
            회의자료 보기
          </Link>
        </div>
      </div>

      {s.actionError ? (
        <Notice tone="error" title={s.actionError.title}>
          {s.actionError.message}
          {s.opinionSaved ? "\n의견은 이미 저장됐어요(새 버전 반영). 다시 누르면 확정만 이어서 해요." : ""}
        </Notice>
      ) : null}
      {ended ? <Notice title="지원 결정을 확정하지 않고 종료한 회의예요">종료 전에 저장한 기록만 볼 수 있어요.</Notice> : done ? <Notice tone="success" title="결정을 저장하고 회의를 확정했어요">확정한 회의는 고칠 수 없어요. 회의자료에서 PDF로 발급할 수 있어요.</Notice> : null}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_260px]">
        <div className="flex min-w-0 flex-col gap-5">
        {meeting.application_form && application ? (
          <ApplicationFormCard
            form={meeting.application_form}
            value={application}
            onChange={(next) => edited(() => setApplication(next))()}
            readOnly={done || s.busy || referralBusy}
            dirty={dirty}
            pdfBusy={s.busy}
            onPdf={() => void s.exportMaterial({ document: "APPLICATION", kind: "PDF" })}
          />
        ) : null}
        <Card className="p-[22px]">
          <h2 className="text-[17px] font-bold leading-6 text-ink">회의 결정 기록</h2>
          <fieldset disabled={done || s.busy || referralBusy} className="mt-5 space-y-6 border-0 p-0">
            <div>
              <p className={label}>1. 지원이 필요한가요?</p>
              <div className="flex flex-wrap gap-2">
                {([[true, "필요해요"], [false, "아니요, 관찰 유지"]] as const).map(([v, text]) => (
                  <button
                    key={text}
                    type="button"
                    aria-pressed={need === v}
                    onClick={edited(() => setNeed(v))}
                    className={`h-[42px] rounded-[10px] px-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                      need === v ? "border-2 border-brand bg-brand-soft text-brand-dark" : "border border-line bg-surface text-ink hover:bg-canvas"
                    }`}
                  >
                    {text}
                  </button>
                ))}
              </div>
            </div>
            {need ? <a href="#meeting-referral" className="text-sm font-semibold text-brand underline">학생맞춤통합지원 연계 의뢰서 작성으로 이동</a> : null}

            {need ? (
              <div>
                <p className={label}>2. 지원 단계 (MTSS)</p>
                <div className="flex flex-wrap gap-2">
                  {STAGES.map((st) => (
                    <button
                      key={st.level}
                      type="button"
                      aria-pressed={stage === st.level}
                      onClick={edited(() => setStage(st.level))}
                      className={`h-[42px] rounded-[10px] px-[18px] text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                        stage === st.level ? "border-2 border-warn bg-warn-soft text-warn-ink" : "border border-line bg-surface text-ink hover:bg-canvas"
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div>
              <label htmlFor="d-notes" className={label}>회의 메모</label>
              <textarea
                id="d-notes"
                rows={3}
                maxLength={8000}
                placeholder="논의 내용을 짧게 적어요. 판단이나 진단보다 확인한 사실 위주로."
                value={notes}
                onChange={(e) => edited(() => setNotes(e.target.value))()}
                className="w-full rounded-[10px] border border-line bg-surface px-3 py-2.5 text-sm leading-5 text-ink placeholder:text-placeholder focus-visible:outline-2 focus-visible:outline-brand disabled:bg-canvas"
              />
            </div>
          </fieldset>
        </Card>
          {need && !ended ? (
            <MeetingReferral id={meeting.id} reason={meeting.reason} stage={stage} done={done} busy={s.busy} onBusy={setReferralBusy}
              saveStage={saveDecision} endMeeting={() => s.endAfterReferral({ notes, conclusion, support_level: levelOf(true, stage), application_form: applicationForm })} stageSaved={meeting.support_level === stage && conclusion === meeting.conclusion} />
          ) : null}
        </div>

        <div className="flex min-w-0 flex-col gap-4 xl:sticky xl:top-4 xl:max-h-[calc(100vh-2rem)] xl:overflow-y-auto">
          {/* 녹음으로 기록(최후순위 개발)은 아직 쓰지 않아 숨긴다. 다시 켜려면 이 주석을 푼다.
          <div className="rounded-2xl border border-dashed border-dash-line bg-surface p-[18px]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-[15px] font-semibold text-ink"><Mic aria-hidden className="size-4" />녹음으로 기록 (선택)</h2>
              <span className="rounded-full bg-chip px-2.5 py-1 text-xs font-bold text-ink-2">최후순위 개발</span>
            </div>
            <p className="mt-3 text-[13px] leading-[21px] text-ink-2">
              필요할 때만 켜요. 참석자 구두 동의를 확인한 뒤 노트북에서 음성을 글로 바꾸고, 회의가 끝나면 AI가 결정 칸을 초안으로 채워요. 관리자가 확인해야 저장돼요. 음성과 녹취록은 요약 직후 삭제돼요.
            </p>
            (녹음 받아쓰기는 당분간 쓰지 않아서 버튼을 비활성으로 둔다.
              다시 켜려면 아래 버튼 대신 <VoiceNote disabled={done || s.busy} onText={(t) => edited(() => setNotes((n) => (n ? `${n}\n${t}` : t)))()} />를 두고
              파일 위쪽에서 `import { VoiceNote } from "./VoiceNote";`를 불러온다(components/support/VoiceNote.tsx).)
            <button type="button" disabled className="mt-3 h-10 w-full rounded-[10px] border border-line bg-canvas text-[13px] font-semibold text-placeholder">
              동의 확인 후 녹음 시작
            </button>
          </div>
          */}

          <Card className="p-[18px]">
            <h2 className="text-[15px] font-semibold text-ink">회의자료 핵심</h2>
            <p className="mt-3 text-[13px] leading-[22px] text-ink-2">{meeting.reason || "적어 둔 사유가 없어요."}</p>
            <p className="mt-2 text-xs text-muted">관찰 집계와 근거는 회의자료에서 볼 수 있어요.</p>
          </Card>

          <Card className="p-[18px]">
            <h2 className="text-[15px] font-semibold text-ink">저장하면</h2>
            <ul className="mt-3 space-y-1 text-[13px] leading-[22px] text-ink-2">
              <li>결론·지원 계획·메모가 회의 기록으로 저장돼요.</li>
              <li>지원 단계는 {STAGES.map((st) => st.label.slice(2)).join("·")} 중 하나로, 관찰 유지는 ‘관찰’로 남아요.</li>
              <li>확정하면 자료를 고치거나 다시 만들 수 없어요.</li>
            </ul>
          </Card>

          {problem ? <Notice tone="error" title="확인해 주세요">{problem}</Notice> : null}

          {!done ? (
            <>
              <Button variant="primary" className="h-[52px] w-full rounded-xl text-[15px]" disabled={s.busy || referralBusy} onClick={() => void finish()}>
                {s.busy ? "저장하는 중…" : "회의 종료 · 결정 저장"}
              </Button>
              <Button className="w-full" disabled={s.busy || referralBusy} onClick={() => void temporarySave()}>임시 저장</Button>
            </>
          ) : null}
        </div>
      </div>
    </>
  );
}
