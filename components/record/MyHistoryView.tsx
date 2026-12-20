"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PenLine } from "lucide-react";
import { PageFrame } from "@/components/layout/PageFrame";
import { RecordCard, labels } from "@/components/students/StudentObservationsView";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { useMyObservations } from "@/hooks/useMyObservations";
import { useObservationForm } from "@/hooks/useObservationForm";
import { useStudents } from "@/hooks/useStudents";
import { ToastOnChange } from "@/components/ui/ToastOnChange";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { toast } from "@/lib/ui/toast";
import { ObservationForm, photoField, placeFields, placeIncomplete, type Draft } from "./ObservationForm";
import { ObservationPhoto } from "./ObservationPhoto";
import { EMPTY_RANGE, FilterBar, FilterDateRange, FilterSearch, FilterSelect, inDateRange, type DateRangeValue } from "@/components/ui/FilterBar";
import { AREAS, AREA_NAME } from "@/lib/support/derive";
import { createMatcher } from "@/lib/search/hangul";
import { LoadingBlock } from "@/components/ui/Skeleton";
import type { ObservationIntensity, ObservationPlace, ObservationRecord, StudentSummary } from "@/lib/api/types";

const EMPTY_STUDENTS: StudentSummary[] = [];

/** 내가 쓴 관찰 기록 히스토리. 학생 이름은 기록할 수 있는 학생 목록에서 찾고, 없으면 이름 없이 보인다. */
const draftOf = (r: ObservationRecord): Draft => ({
  items: r.item_codes, strengths: r.strength_codes, intensity: r.intensity as ObservationIntensity | null,
  place: r.place as ObservationPlace | null, placeOther: r.place_other ?? "", memo: r.memo,
  photo: null, existingPhotoId: r.photo_id ?? null, removePhoto: false,
});

export function MyHistoryView() {
  const s = useMyObservations();
  const { confirm, dialog } = useConfirm();
  const [editing, setEditing] = useState<{ record: ObservationRecord; draft: Draft } | null>(null);
  const { data: form } = useObservationForm();
  const { data: students = EMPTY_STUDENTS } = useStudents("observation");
  const l = labels(form);
  const names = useMemo(() => new Map(students.map((x) => [x.id, x.display_name])), [students]);

  const [query, setQuery] = useState("");
  const [area, setArea] = useState("");
  const [intensity, setIntensity] = useState("");
  const [place, setPlace] = useState("");
  const [range, setRange] = useState<DateRangeValue>(EMPTY_RANGE);
  const active = Boolean(query.trim() || area || intensity || place || range.from || range.to);
  const reset = () => { setQuery(""); setArea(""); setIntensity(""); setPlace(""); setRange(EMPTY_RANGE); };
  const areaOptions = [...AREAS.map((a) => ({ value: a, label: AREA_NAME[a] })), { value: "S", label: AREA_NAME.S }];
  // 불러온 기록 안에서 거른다. 학생 이름은 기록할 수 있는 학생 목록에 있는 이름만 찾을 수 있다.
  const rows = useMemo(() => {
    const match = createMatcher(query);
    return s.rows.filter((r) => {
      if (query.trim() && !match(names.get(r.student_id) ?? "")) return false;
      if (area === "S" ? r.strength_codes.length === 0 : area && !r.item_codes.some((c) => c.startsWith(area))) return false;
      if (intensity && r.intensity !== intensity) return false;
      if (place && r.place !== place) return false;
      return inDateRange(r.created_at, range);
    });
  }, [s.rows, names, query, area, intensity, place, range]);
  const askRemove = async (r: ObservationRecord) => {
    const ok = await confirm({
      title: "이 관찰 기록을 삭제할까요?",
      message: `${names.get(r.student_id) ?? "학생"} 기록이 조회와 통계에서 빠지고 첨부 사진도 지워져요. 이미 확정된 회의 자료는 당시 내용 그대로 남아요. 되돌릴 수 없어요.`,
      confirmLabel: "삭제",
      tone: "danger",
    });
    if (ok && await s.remove(r)) toast.success("기록을 삭제했어요", "목록과 통계에 반영됐어요.");
  };
  const save = async () => {
    if (!editing || placeIncomplete(editing.draft)) return;
    const d = editing.draft;
    const done = await s.update(editing.record, { item_codes: d.items, strength_codes: d.strengths, intensity: d.intensity, ...placeFields(d), photo: photoField(d), memo: d.memo.trim() });
    if (done) { setEditing(null); toast.success("기록을 수정했어요", "목록과 통계에 반영됐어요."); }
  };
  if (editing && form) {
    return (
      <PageFrame title="관찰 기록 수정" subtitle={`${names.get(editing.record.student_id) ?? "학생"} · 학생은 바꿀 수 없어요`}>
        {dialog}
        <div className="mx-auto w-full max-w-[760px] bg-app-bg shadow-[0_0_0_1px_var(--color-app-line)]">
          <ObservationForm spec={form} draft={editing.draft} onChange={(draft) => setEditing({ ...editing, draft })} onSave={() => void save()} busy={s.busyId !== null} error={s.actionError} saveLabel="수정 저장" recordId={editing.record.id} onCancel={() => setEditing(null)} />
        </div>
      </PageFrame>
    );
  }
  return (
    <PageFrame
      title="내 기록 히스토리"
      subtitle="내가 직접 쓴 관찰 기록 · 현재 학년도 · 최신순"
      aside={<Link href="/record" className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><PenLine aria-hidden className="size-4" />관찰 기록하기</Link>}
    >
      {dialog}
      <ToastOnChange tone="error" value={s.actionError} />
      <Notice>내가 쓴 기록만 보여요. 다른 교직원의 기록은 볼 수 없어요.</Notice>
      {s.query.isPending ? <LoadingBlock label="기록을 불러오는 중이에요" variant="list" /> : null}
      {s.loadError ? (
        <div className="space-y-3">
          <Notice tone="error" title={s.loadError.title}>{s.loadError.message}</Notice>
          <Button onClick={() => void s.query.refetch()}>다시 시도</Button>
        </div>
      ) : null}
      {s.query.isSuccess ? (
        s.rows.length === 0 ? (
          <div className="rounded-2xl border border-line bg-surface px-6 py-12 text-center text-sm text-muted">아직 쓴 관찰 기록이 없어요.</div>
        ) : (
          <>
            <div className="rounded-2xl border border-line bg-surface">
              <FilterBar shown={rows.length} total={s.rows.length} unit="건" active={active} onReset={reset}>
                <FilterSearch value={query} onChange={setQuery} label="학생 이름 검색" placeholder="학생 이름 검색 (초성도 돼요)" width={220} />
                <FilterSelect value={area} onChange={setArea} label="영역" allLabel="영역 전체" options={areaOptions} />
                <FilterSelect value={intensity} onChange={setIntensity} label="강도" allLabel="강도 전체" options={(form?.intensities ?? []).map((o) => ({ value: o.code, label: o.label }))} />
                <FilterSelect value={place} onChange={setPlace} label="장소" allLabel="장소 전체" options={(form?.places ?? []).map((o) => ({ value: o.code, label: o.label }))} />
                <FilterDateRange label="기록일" value={range} onChange={setRange} />
              </FilterBar>
              {active && s.hasMore ? <p className="border-t border-line-soft px-4 py-2 text-xs text-muted">지금까지 불러온 기록 안에서 걸렀어요. 아래 [더 보기]로 더 불러오면 더 나올 수 있어요.</p> : null}
            </div>
            {rows.length === 0 ? <div className="rounded-2xl border border-line bg-surface px-6 py-10 text-center text-sm text-muted">조건에 맞는 기록이 없어요.</div> : null}
            <ul className="space-y-3">{rows.map((r) => (
              <RecordCard key={r.id} record={r} l={l} student={names.get(r.student_id)} extra={r.photo_id ? <ObservationPhoto recordId={r.id} photoId={r.photo_id} /> : r.has_photo ? <p className="text-xs text-muted">학교망 밖에서는 첨부한 사진을 볼 수 없어요.</p> : undefined} actions={
                <>
                  <Button size="sm" disabled={s.busyId !== null || !form} onClick={() => setEditing({ record: r, draft: draftOf(r) })}>수정</Button>
                  <Button size="sm" disabled={s.busyId !== null} onClick={() => void askRemove(r)} className="!border-danger !text-danger">{s.busyId === r.id ? "삭제 중…" : "삭제"}</Button>
                </>
              } />
            ))}</ul>
            <ToastOnChange tone="error" value={s.moreError} />
            {s.hasMore ? <Button disabled={s.loadingMore} onClick={s.more}>{s.loadingMore ? "불러오는 중…" : "더 보기"}</Button> : null}
          </>
        )
      ) : null}
    </PageFrame>
  );
}
