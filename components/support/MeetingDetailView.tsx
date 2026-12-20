"use client";

import Link from "next/link";
import { ClipboardCheck } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { Toggle } from "@/components/ui/Toggle";
import { useAccess } from "@/hooks/useAccess";
import { useMeeting } from "@/hooks/useMeetings";
import type { Meeting } from "@/lib/api/types";
import { SUPPORT_LEVEL_LABEL, longDate } from "@/lib/support/derive";
import { ConvocationCard } from "./ConvocationCard";
import { MaterialTree } from "./MaterialTree";
import { useSupportPaths } from "./useSupportPaths";
import { ToastOnChange } from "@/components/ui/ToastOnChange";
import { LoadingBlock } from "@/components/ui/Skeleton";

const AGENDA = [
  "지원 대상 여부: 관찰된 행동의 맥락 확인 (담임·상담교사 의견)",
  "지원 단계 결정: 보편 · 선별 · 집중",
  "사례 담당자와 지원 방법 (상담, 학습, 복지 연계 등)",
  "강점 활용 방안",
  "다음 점검일",
];
const heading = "text-[15px] font-bold leading-[21px] text-brand-dark";

/** 회의자료·회의 설정 화면: 자동으로 모은 자료를 고치기 전에 확인하고, 일정과 참석자를 정해 소집한다. */
export function MeetingDetailView({ id }: { id: string }) {
  // 사진을 붙이면 회의 version이 바뀌어 Body가 새로 그려지므로, 안내 문구는 그 바깥에서 들고 있는다.
  const [photoNote, setPhotoNote] = useState(false);
  const s = useMeeting(id);
  const paths = useSupportPaths();
  return (
    <>
      <p className="text-[13px] print:hidden">
        <Link href={paths.meetings} className="font-semibold text-brand underline-offset-2 hover:underline">← 사례회의 목록</Link>
      </p>
      {s.query.isPending ? <LoadingBlock label="회의를 불러오는 중이에요" variant="list" /> : null}
      {s.error ? (
        <div className="space-y-3">
          <Notice tone="error" title={s.error.title}>{s.error.message}</Notice>
          <Button onClick={() => void s.reload()}>다시 시도</Button>
        </div>
      ) : null}
      {s.query.isSuccess && s.meeting ? <Body key={`${s.meeting.id}-${s.meeting.version}`} s={s} meeting={s.meeting} photoNote={photoNote} setPhotoNote={setPhotoNote} /> : null}
    </>
  );
}

function Body({ s, meeting, photoNote, setPhotoNote }: { s: ReturnType<typeof useMeeting>; meeting: Meeting; photoNote: boolean; setPhotoNote: (v: boolean) => void }) {
  const paths = useSupportPaths();
  // 권한을 확인하기 전에는 기존대로 보이고, 소집 권한이 없다고 확인되면 소집 동작을 숨긴다.
  const canConvene = useAccess()?.canConvene ?? true;
  const ended = meeting.state === "ENDED";
  const done = meeting.state !== "DRAFT";
  const [includeMemo, setIncludeMemo] = useState(false);
  const [includePhotos, setIncludePhotos] = useState(false);
  const [caption, setCaption] = useState("");
  const out = (kind: "PDF") => void s.exportMaterial({ kind, include_memo: includeMemo, include_photos: includePhotos });
  const hasDecision = meeting.conclusion.trim() !== "" || meeting.support_plan.trim() !== "";

  return (
    <>
      <div className="flex flex-wrap items-center gap-3 rounded-[14px] bg-brand-soft px-4 py-3 text-brand-dark print:hidden">
        <ClipboardCheck aria-hidden className="size-[22px] shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold leading-[21px]">{ended ? "종료된 회의자료예요" : done ? "확정된 회의자료예요" : "회의자료를 자동으로 만들었어요"}</p>
          <p className="text-[13px] leading-[18px]">
            {done ? "이 회의의 자료는 고치거나 다시 만들 수 없어요." : "올해 관찰 기록과 강점, 이전 지원 이력까지 모아 정리했어요. 회의 전에 자료를 다시 만들 수 있어요."}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outlineBrand" size="sm" className="h-[38px]" disabled={s.busy} onClick={() => out("PDF")}>PDF로 저장</Button>
          <Button variant="outlineBrand" size="sm" className="h-[38px]" disabled={s.busy} onClick={() => window.print()}>인쇄</Button>
          {!done ? (
            <Button variant="outlineBrand" size="sm" className="h-[38px]" disabled={s.busy} onClick={() => void s.refresh()}>다시 생성</Button>
          ) : null}
        </div>
      </div>
      <ToastOnChange tone="error" value={s.actionError} />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_333px] print:block">
        <Card className="px-8 py-7 print:border-0 print:p-0 print:shadow-none">
          <header className="border-b-2 border-ink pb-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs text-muted">학생맞춤통합지원 사례회의 자료 · 대외비</p>
                <h1 className="mt-1 text-[22px] font-bold leading-[31px] text-ink">{meeting.title}</h1>
              </div>
              <div className="text-right text-xs leading-[19px] text-muted">
                <p>{meeting.academic_year}학년도 · 자료 v{meeting.version}</p>
                <p>생성: {longDate(meeting.created_at)}</p>
                <p>갱신: {longDate(meeting.updated_at)}</p>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge tone={done ? "brand" : "warn"}>{ended ? "종료" : done ? "확정" : "진행 전"}</Badge>
              {meeting.support_level ? <Badge tone="info">{SUPPORT_LEVEL_LABEL[meeting.support_level]}</Badge> : null}
              {done && meeting.retention_type === "RETAINED" ? <Badge tone="lime">보존 대상</Badge> : null}
            </div>
          </header>

          <MaterialSections meeting={meeting} />
          <section className="mt-6">
            <h2 className={heading}>결정 사항</h2>
            {hasDecision ? (
              <div className="mt-2 space-y-2 rounded-[10px] bg-th px-4 py-3 text-sm leading-[22px] text-ink">
                {meeting.conclusion ? <p className="font-semibold">{meeting.conclusion}</p> : null}
                {meeting.support_plan ? <p className="whitespace-pre-line text-ink-2">{meeting.support_plan}</p> : null}
              </div>
            ) : (
              <p className="mt-2 rounded-[10px] border border-dashed border-dash-line px-4 py-5 text-center text-[13px] text-muted">
                회의 진행 화면에서 기록하면 자동으로 채워져요
              </p>
            )}
          </section>
        </Card>

        <div className="flex min-w-0 flex-col gap-4 print:hidden">
          <ConvocationCard
            id={meeting.id}
            startHref={paths.session(meeting.id)}
            startLabel={ended ? "기록 보기" : done ? "결정 기록 보기" : "회의 시작"}
            saveBeforeStart={!done}
            finished={done}
            canConvene={canConvene}
            middle={
              <Card className="p-[18px]">
                <h2 className="text-base font-semibold text-ink">자료에 넣을 내용</h2>
                <ul className="mt-3 space-y-3 text-sm text-ink">
                  <li className="flex items-center justify-between gap-3">
                    <span>관찰 메모 원문 포함</span>
                    <Toggle checked={includeMemo} onChange={setIncludeMemo} label="관찰 메모 원문 포함" />
                  </li>
                  <li className="flex items-center justify-between gap-3">
                    <span>학생 사진 포함</span>
                    <Toggle checked={includePhotos} onChange={setIncludePhotos} label="학생 사진 포함" />
                  </li>
                </ul>
                <p className="mt-3 text-xs leading-[18px] text-muted">
                  자료 열람과 출력은 모두 기록되고, 출력물에는 출력자·시각이 워터마크로 들어가요. 메모·사진을 넣으려면 ‘메모·사진 포함’ 권한이 필요해요.
                </p>
                {!done ? (
                  <div className="mt-3 space-y-2 border-t border-line-soft pt-3">
                    <p className="text-[13px] font-semibold text-ink">사진 첨부</p>
                    <input
                      aria-label="사진 설명"
                      maxLength={200}
                      placeholder="사진 설명 (선택)"
                      value={caption}
                      disabled={s.busy}
                      onChange={(e) => setCaption(e.target.value)}
                      className="h-9 w-full rounded-[9px] border border-line bg-surface px-2.5 text-[13px] text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-brand"
                    />
                    <input
                      aria-label="사진 파일"
                      type="file"
                      accept="image/png,image/jpeg"
                      disabled={s.busy}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        if (await s.attachPhoto(file, caption.trim())) {
                          setCaption("");
                          setPhotoNote(true);
                        }
                      }}
                      className="block w-full text-[13px] text-ink-2 file:mr-3 file:h-9 file:rounded-[9px] file:border file:border-line file:bg-surface file:px-3.5 file:text-[13px] file:font-semibold file:text-ink"
                    />
                    <p className="text-xs text-muted">PNG·JPEG, 작은 썸네일로 줄여 올려요.</p>
                    {photoNote ? <p role="status" className="text-xs text-brand-dark">사진을 붙였어요.</p> : null}
                  </div>
                ) : null}
                {s.exports.length > 0 ? (
                  <div className="mt-3 border-t border-line-soft pt-3">
                    <h3 className="text-[13px] font-bold text-ink">발급 이력</h3>
                    <ul className="mt-1.5 space-y-1 text-xs text-muted">
                      {s.exports.map((x) => (
                        <li key={x.id}>
                          {x.kind === "PDF" ? "PDF" : "인쇄"} · {longDate(x.created_at)} · v{x.version}
                          {x.include_memo ? " · 메모" : ""}
                          {x.include_photos ? " · 사진" : ""}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </Card>
            }
          />
        </div>
      </div>
    </>
  );
}

/** 서버가 모아 준 회의자료(material)를 칸별로 보여 준다. 칸에 없는 키는 "기타 항목"으로 맨 아래에 둔다. */
const SECTIONS: { title: string; keys: string[] }[] = [
  { title: "학생·집계 기간", keys: ["student", "period"] },
  { title: "영역별 관찰 요약", keys: ["domains"] },
  { title: "시간순 기록", keys: ["timeline"] },
  { title: "강점", keys: ["strengths"] },
  { title: "이전 지원 이력", keys: ["history"] },
];

function pick(material: Record<string, unknown>, keys: string[]) {
  const out: Record<string, unknown> = {};
  for (const k of keys) if (k in material) out[k] = material[k];
  return out;
}

function MaterialSections({ meeting }: { meeting: Meeting }) {
  const m = meeting.material ?? {};
  const used = new Set(["agenda", ...SECTIONS.flatMap((x) => x.keys)]);
  const rest = Object.fromEntries(Object.entries(m).filter(([k]) => !used.has(k)));
  const agenda = Array.isArray(m.agenda) ? m.agenda : null;
  const shown = SECTIONS.filter((x) => Object.keys(pick(m, x.keys)).length > 0);
  const hasRest = Object.keys(rest).length > 0;
  return (
    <>
      <section className="mt-6">
        <h2 className={heading}>1. 감지 사유</h2>
        <p className="mt-2 text-sm leading-[22px] text-ink">{meeting.reason || "적어 둔 사유가 없어요."}</p>
      </section>
      {shown.map(({ title, keys }, i) => {
        const part = pick(m, keys);
        return (
          <section key={title} className="mt-6">
            <h2 className={heading}>{i + 2}. {title}</h2>
            {title === "학생·집계 기간" ? <p className="mb-2 text-xs text-muted">기록자는 직무만 표시해요. 메모 원문은 설정에서 켠 경우에만 들어가요.</p> : null}
            <MaterialTree value={part} />
          </section>
        );
      })}
      {hasRest ? (
        <section className="mt-6">
          <h2 className={heading}>{shown.length + 2}. 기타 자료</h2>
          <MaterialTree value={rest} />
        </section>
      ) : null}
      <section className="mt-6">
        <h2 className={heading}>{shown.length + (hasRest ? 3 : 2)}. 논의 안건{agenda ? "" : " (기본 제안)"}</h2>
        {agenda ? (
          <div className="mt-2"><MaterialTree value={agenda} /></div>
        ) : (
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-[21px] text-ink">
            {AGENDA.map((a) => <li key={a}>{a}</li>)}
          </ul>
        )}
      </section>
    </>
  );
}
