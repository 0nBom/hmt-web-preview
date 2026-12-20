"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { PageFrame } from "@/components/layout/PageFrame";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { useObservationForm } from "@/hooks/useObservationForm";
import { useStudentObservations, useStudentProgress } from "@/hooks/useStudentObservations";
import { SUPPORT_LEVEL_LABEL } from "@/lib/support/derive";
import type { SupportLevel } from "@/lib/api/types";
import type { ObservationForm, ObservationRecord } from "@/lib/api/types";
import { ToastOnChange } from "@/components/ui/ToastOnChange";
import { LoadingBlock } from "@/components/ui/Skeleton";

const dateTime = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString("ko-KR", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" });
};

/** 코드 → 이름(관찰 양식에서). 양식을 못 불러오면 코드를 그대로 보인다. */
export function labels(form: ObservationForm | null | undefined) {
  const item = new Map<string, string>();
  const strength = new Map<string, string>();
  const intensity = new Map<string, string>();
  const place = new Map<string, string>();
  for (const d of form?.domains ?? []) for (const i of d.items) item.set(i.code, i.label);
  for (const s of form?.strengths ?? []) strength.set(s.code, s.label);
  for (const o of form?.intensities ?? []) intensity.set(o.code, o.label);
  for (const o of form?.places ?? []) place.set(o.code, o.label);
  return { item, strength, intensity, place };
}

/** 담임이 우리 반 학생에게 쓰인 관찰 기록(다른 교직원이 쓴 것 포함)을 보는 화면. 작성자는 서버가 알려 주지 않는다. */
export function StudentObservationsView({ studentId }: { studentId: string }) {
  const s = useStudentObservations(studentId);
  const { data: form } = useObservationForm();
  const l = labels(form);
  return (
    <PageFrame
      title={s.name ? `${s.name} 학생의 관찰 기록` : "학생 관찰 기록"}
      subtitle="현재 학년도 · 최신순"
      aside={<Link href="/students" className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><ArrowLeft aria-hidden className="size-4" />학생 명단</Link>}
    >
      <ProgressCard studentId={studentId} />
      <Notice>이 학생에게 쓰인 기록을 작성자와 관계없이 모아 보여요. 누가 썼는지는 표시되지 않고, 열람은 모두 기록돼요.</Notice>
      {s.query.isPending ? <LoadingBlock label="기록을 불러오는 중이에요" variant="list" /> : null}
      {s.loadError ? (
        <div className="space-y-3">
          <Notice tone="error" title={s.loadError.title}>{s.loadError.message}</Notice>
          <Button onClick={() => void s.query.refetch()}>다시 시도</Button>
        </div>
      ) : null}
      {s.query.isSuccess ? (
        s.rows.length === 0 ? (
          <div className="rounded-2xl border border-line bg-surface px-6 py-12 text-center text-sm text-muted">아직 이 학생에게 쓰인 관찰 기록이 없어요.</div>
        ) : (
          <>
            <ul className="space-y-3">{s.rows.map((r) => <RecordCard key={r.id} record={r} l={l} />)}</ul>
            <ToastOnChange tone="error" value={s.moreError} />
            {s.hasMore ? <Button disabled={s.loadingMore} onClick={s.more}>{s.loadingMore ? "불러오는 중…" : "더 보기"}</Button> : null}
          </>
        )
      ) : null}
    </PageFrame>
  );
}

function Chips({ codes, names, tone }: { codes: string[]; names: Map<string, string>; tone: string }) {
  return (
    <>
      {codes.map((c) => <span key={c} className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone}`}>{names.get(c) ?? c}</span>)}
    </>
  );
}

export function RecordCard({ record: r, l, student, actions, extra }: { record: ObservationRecord; l: ReturnType<typeof labels>; student?: string; /** 수정·삭제 같은 버튼(내 기록에서만) */ actions?: ReactNode; /** 사진 같은 추가 내용 */ extra?: ReactNode }) {
  return (
    <li>
      <Card className="space-y-2.5 p-4">
        <p className="text-xs text-muted">{student ? <b className="mr-2 text-sm text-ink">{student}</b> : null}{dateTime(r.created_at)}</p>
        <div className="flex flex-wrap gap-1.5">
          <Chips codes={r.item_codes} names={l.item} tone="bg-brand-soft text-brand-dark" />
          <Chips codes={r.strength_codes} names={l.strength} tone="bg-lime-soft text-lime-deep" />
          {r.intensity ? <span className="rounded-full bg-chip px-2.5 py-0.5 text-xs font-semibold text-ink-2">강도 {l.intensity.get(r.intensity) ?? r.intensity}</span> : null}
          {r.place ? <span className="rounded-full bg-chip px-2.5 py-0.5 text-xs font-semibold text-ink-2">{r.place === "OTHER" && r.place_other ? `기타 (${r.place_other})` : (l.place.get(r.place) ?? r.place)}</span> : null}
        </div>
        {r.memo ? <p className="whitespace-pre-wrap text-sm leading-6 text-ink">{r.memo}</p> : null}
        {extra}
        {actions ? <div className="flex gap-2 pt-1">{actions}</div> : null}
      </Card>
    </li>
  );
}

const STATE_LABEL: Record<string, string> = { DRAFT: "회의 준비·진행 중", FINALIZED: "지원 결정 확정", ENDED: "결정 없이 종료" };
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("ko-KR", { year: "numeric", month: "long", day: "numeric" }) : "-");

/** 이 학생의 사례회의·지원 진행 상황. 이력이 없는 것과 조회에 실패한 것을 구분해 보여 준다. */
function ProgressCard({ studentId }: { studentId: string }) {
  const p = useStudentProgress(studentId);
  return (
    <Card className="space-y-2 p-4">
      <h2 className="text-[15px] font-semibold text-ink">지원 진행 상황</h2>
      {p.query.isPending ? <p role="status" className="text-sm text-muted">불러오는 중이에요…</p> : null}
      {p.error ? (
        <div className="space-y-2">
          <Notice tone="error" title={p.error.title}>{p.error.message}</Notice>
          <Button size="sm" onClick={() => void p.query.refetch()}>다시 시도</Button>
        </div>
      ) : null}
      {p.query.isSuccess && p.rows.length === 0 ? <p className="text-sm text-muted">아직 이 학생의 사례회의·지원 내역이 없어요.</p> : null}
      {p.rows.length > 0 ? (
        <ul className="divide-y divide-line-soft text-sm">
          {p.rows.map((r) => (
            <li key={r.meeting_id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span className="font-semibold text-ink">{STATE_LABEL[r.state] ?? "상태 확인 중"}</span>
              <span className="text-ink-2">{r.support_level ? SUPPORT_LEVEL_LABEL[r.support_level as SupportLevel] ?? "지원 단계 미정" : "지원 단계 없음"}</span>
              <span className="text-xs text-muted">{r.finalized_at ? `${when(r.finalized_at)} 종료` : "진행 중"}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}
