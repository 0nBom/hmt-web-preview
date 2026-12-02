"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { useMeeting } from "@/hooks/useMeetings";
import type { Meeting, SupportLevel } from "@/lib/api/types";
import { SUPPORT_LEVELS, SUPPORT_LEVEL_LABEL, longDate } from "@/lib/support/derive";
import { MaterialTree } from "./MaterialTree";
import { Toggle } from "@/components/ui/Toggle";
import { useSupportPaths } from "./useSupportPaths";

const area =
  "w-full rounded-[10px] border border-line bg-surface px-3.5 py-2.5 text-sm leading-5 text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-brand disabled:bg-canvas";

const RESULT: Record<NonNullable<Meeting["result"]>, string> = {
  SUPPORT_CONFIRMED: "지원 확정",
  MONITORING_CONTINUED: "관찰 유지",
  NOT_CRITICAL: "해당 없음",
};

export function MeetingDetailView({ id }: { id: string }) {
  const s = useMeeting(id);
  const paths = useSupportPaths();

  return (
    <>
      <p className="text-[13px]">
        <Link href={paths.meetings} className="font-semibold text-brand underline-offset-2 hover:underline">
          ← 사례회의 목록
        </Link>
      </p>

      {s.status === "loading" ? (
        <p role="status" className="py-16 text-center text-sm text-muted">회의를 불러오는 중이에요…</p>
      ) : null}
      {s.status === "error" && s.error ? (
        <div className="space-y-3">
          <Notice tone="error" title={s.error.title}>{s.error.message}</Notice>
          <Button onClick={s.reload}>다시 시도</Button>
        </div>
      ) : null}

      {s.status === "ready" && s.meeting ? (
        // 서버의 version이 바뀌면(저장·갱신·확정) 입력 상태를 새 값으로 다시 시작한다.
        <MeetingBody key={`${s.meeting.id}-${s.meeting.version}`} s={s} meeting={s.meeting} />
      ) : null}
    </>
  );
}

function MeetingBody({ s, meeting }: { s: ReturnType<typeof useMeeting>; meeting: Meeting }) {
  const done = meeting.state === "FINALIZED";
  const [notes, setNotes] = useState(meeting.notes);
  const [conclusion, setConclusion] = useState(meeting.conclusion);
  const [plan, setPlan] = useState(meeting.support_plan);
  const [level, setLevel] = useState<SupportLevel | null>(meeting.support_level);
  const [includeMemo, setIncludeMemo] = useState(false);
  const [includePhotos, setIncludePhotos] = useState(false);
  const [needLevel, setNeedLevel] = useState(false);
  const [saved, setSaved] = useState(false);
  const [caption, setCaption] = useState("");
  const [photoNote, setPhotoNote] = useState(false);

  const dirty = notes !== meeting.notes || conclusion !== meeting.conclusion || plan !== meeting.support_plan;

  return (
    <>
      <PageHeader
        title={meeting.title}
        description={`${meeting.academic_year}학년도 · ${longDate(meeting.created_at)} 만듦`}
        aside={
          <div className="flex items-center gap-1.5">
            <Badge tone={done ? "brand" : "warn"}>{done ? "확정" : "진행 중"}</Badge>
            {meeting.support_level ? <Badge tone="info">{SUPPORT_LEVEL_LABEL[meeting.support_level]}</Badge> : null}
            {meeting.result ? <Badge tone="neutral">{RESULT[meeting.result]}</Badge> : null}
            {done && meeting.retention_type === "RETAINED" ? <Badge tone="lime">보존 대상</Badge> : null}
          </div>
        }
      />

      {s.actionError ? <Notice tone="error" title={s.actionError.title}>{s.actionError.message}</Notice> : null}
      {saved && !s.actionError ? <Notice tone="success" title="저장했어요">의견을 서버에 저장했어요.</Notice> : null}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card>
            <CardHeader title="회의 사유" />
            <p className="px-[18px] pb-4 text-sm leading-6 text-ink-2">{meeting.reason || "적어 둔 사유가 없어요."}</p>
          </Card>

          <Card>
            <CardHeader
              title="근거 자료"
              aside={
                done ? undefined : (
                  <Button size="sm" disabled={s.busy} onClick={() => void s.refresh()}>
                    자료 다시 모으기
                  </Button>
                )
              }
            />
            <div className="px-[18px] pb-4">
              <MaterialTree value={meeting.material} />
            </div>
          </Card>

          <Card className="p-[18px]">
            <h2 className="text-base font-semibold text-ink">회의 의견</h2>
            <form
              className="mt-3 space-y-3.5"
              onSubmit={async (e) => {
                e.preventDefault();
                if (done || !dirty) return;
                setSaved(await s.edit({ notes, conclusion, support_plan: plan }));
              }}
            >
              {([
                ["notes", "회의 메모", notes, setNotes, 4],
                ["conclusion", "결론", conclusion, setConclusion, 3],
                ["plan", "지원 계획", plan, setPlan, 4],
              ] as const).map(([key, label, value, set, rows]) => (
                <div key={key}>
                  <label htmlFor={`m-${key}`} className="mb-1.5 block text-[13px] font-semibold text-ink">{label}</label>
                  <textarea
                    id={`m-${key}`}
                    rows={rows}
                    maxLength={4000}
                    value={value}
                    disabled={done || s.busy}
                    onChange={(e) => {
                      setSaved(false);
                      set(e.target.value);
                    }}
                    className={area}
                  />
                </div>
              ))}
              {!done ? (
                <Button type="submit" disabled={s.busy || !dirty}>
                  {s.busy ? "저장하는 중…" : "의견 저장"}
                </Button>
              ) : null}
            </form>
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          {!done ? (
            <Card className="p-[18px]">
              <h2 className="text-base font-semibold text-ink">지원 수준 확정</h2>
              <p className="mt-0.5 text-xs text-muted">확정하면 이 회의는 수정·자료 갱신·사진 추가를 할 수 없어요.</p>
              <fieldset className="mt-3">
                <legend className="sr-only">지원 수준</legend>
                <div className="flex flex-wrap gap-1.5">
                  {SUPPORT_LEVELS.map((l) => (
                    <button
                      key={l}
                      type="button"
                      aria-pressed={level === l}
                      disabled={s.busy}
                      onClick={() => {
                        setLevel(l);
                        setNeedLevel(false);
                      }}
                      className={`h-9 rounded-[9px] border px-3.5 text-[13px] font-semibold focus-visible:outline-2 focus-visible:outline-brand ${
                        level === l ? "border-brand bg-brand-soft text-brand-dark" : "border-line bg-surface text-ink hover:bg-canvas"
                      }`}
                    >
                      {SUPPORT_LEVEL_LABEL[l]}
                    </button>
                  ))}
                </div>
                {needLevel ? <p role="alert" className="mt-1.5 text-xs text-danger">지원 수준을 골라 주세요.</p> : null}
              </fieldset>
              <Button
                variant="primary"
                className="mt-3 w-full"
                disabled={s.busy || conclusion.trim() === "" || (level !== null && level !== "NONE" && plan.trim() === "")}
                onClick={() => {
                  if (!level) return setNeedLevel(true);
                  void s.finalize({ support_level: level, conclusion: conclusion.trim(), ...(plan.trim() ? { support_plan: plan.trim() } : {}) });
                }}
              >
                {s.busy ? "확정하는 중…" : "지원 수준 확정"}
              </Button>
              {conclusion.trim() === "" ? <p className="mt-1.5 text-xs text-muted">왼쪽 ‘결론’을 먼저 적어 주세요.</p> : null}
              {conclusion.trim() !== "" && level !== null && level !== "NONE" && plan.trim() === "" ? (
                <p className="mt-1.5 text-xs text-muted">‘지원 없음’ 말고는 ‘지원 계획’도 꼭 적어야 해요.</p>
              ) : null}
              <p className="mt-2 text-xs leading-[18px] text-muted">
                ‘지원 없음’은 일반 기록이고, 그 밖의 수준은 보존 대상 기록으로 남아요. 결과는 수준에 따라 서버가 정해요.
              </p>
            </Card>
          ) : null}

          {!done ? (
            <Card className="p-[18px]">
              <h2 className="text-base font-semibold text-ink">사진 첨부</h2>
              <p className="mt-0.5 text-xs text-muted">
                PNG·JPEG. 서버 한도가 작아서 작은 썸네일로 줄여 올려요. 첨부하려면 ‘메모·사진 포함’ 권한이 필요해요.
              </p>
              <div className="mt-3 space-y-2">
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
              </div>
              <p className="mt-2 text-xs text-muted">사진을 붙이면 회의를 다시 불러와서, 저장하지 않은 의견은 지워져요.</p>
              {photoNote ? <p role="status" className="mt-1 text-xs text-brand-dark">사진을 붙였어요.</p> : null}
            </Card>
          ) : null}

          <Card className="p-[18px]">
            <h2 className="text-base font-semibold text-ink">회의자료 내보내기</h2>
            <p className="mt-0.5 text-xs text-muted">PDF를 받고, 발급과 인쇄 요청은 모두 기록돼요. 메모·사진은 기본으로 빠지고, 넣으려면 ‘메모·사진 포함’ 권한이 필요해요.</p>
            <ul className="mt-3 space-y-2.5 text-[13px] text-ink-2">
              <li className="flex items-center justify-between gap-3">
                <span>관찰 메모 원문 포함</span>
                <Toggle checked={includeMemo} onChange={setIncludeMemo} label="관찰 메모 원문 포함" />
              </li>
              <li className="flex items-center justify-between gap-3">
                <span>첨부 사진 포함</span>
                <Toggle checked={includePhotos} onChange={setIncludePhotos} label="첨부 사진 포함" />
              </li>
            </ul>
            <div className="mt-3 flex gap-2">
              {(["PDF", "PRINT"] as const).map((kind) => (
                <Button
                  key={kind}
                  className="flex-1"
                  disabled={s.busy}
                  onClick={() => void s.exportMaterial({ kind, include_memo: includeMemo, include_photos: includePhotos })}
                >
                  {kind === "PDF" ? "PDF 발급" : "인쇄 요청"}
                </Button>
              ))}
            </div>
            {s.exports.length > 0 ? (
              <div className="mt-4 border-t border-line-soft pt-3">
                <h3 className="text-[13px] font-bold text-ink">발급 이력</h3>
                <ul className="mt-1.5 space-y-1 text-xs text-muted">
                  {s.exports.map((x) => (
                    <li key={x.id}>
                      {x.kind === "PDF" ? "PDF" : "인쇄"} · {longDate(x.created_at)} · v{x.version}
                      {x.include_memo ? " · 메모 포함" : ""}
                      {x.include_photos ? " · 사진 포함" : ""}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </Card>
        </div>
      </div>
    </>
  );
}
