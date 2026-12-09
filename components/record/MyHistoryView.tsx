"use client";

import Link from "next/link";
import { useMemo } from "react";
import { PenLine } from "lucide-react";
import { PageFrame } from "@/components/layout/PageFrame";
import { RecordCard, labels } from "@/components/students/StudentObservationsView";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { useMyObservations } from "@/hooks/useMyObservations";
import { useObservationForm } from "@/hooks/useObservationForm";
import { useStudents } from "@/hooks/useStudents";
import { ToastOnChange } from "@/components/ui/ToastOnChange";
import { LoadingBlock } from "@/components/ui/Skeleton";

/** 내가 쓴 관찰 기록 히스토리. 학생 이름은 기록할 수 있는 학생 목록에서 찾고, 없으면 이름 없이 보인다. */
export function MyHistoryView() {
  const s = useMyObservations();
  const { form } = useObservationForm();
  const { students } = useStudents("observation");
  const l = labels(form);
  const names = useMemo(() => new Map(students.map((x) => [x.id, x.display_name])), [students]);
  return (
    <PageFrame
      title="내 기록 히스토리"
      subtitle="내가 직접 쓴 관찰 기록 · 현재 학년도 · 최신순"
      aside={<Link href="/record" className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><PenLine aria-hidden className="size-4" />관찰 기록하기</Link>}
    >
      <Notice>내가 쓴 기록만 보여요. 다른 교직원의 기록은 볼 수 없어요.</Notice>
      {s.status === "loading" ? <LoadingBlock label="기록을 불러오는 중이에요" variant="list" /> : null}
      {s.status === "error" && s.error ? (
        <div className="space-y-3">
          <Notice tone="error" title={s.error.title}>{s.error.message}</Notice>
          <Button onClick={s.reload}>다시 시도</Button>
        </div>
      ) : null}
      {s.status === "ready" ? (
        s.rows.length === 0 ? (
          <div className="rounded-2xl border border-line bg-surface px-6 py-12 text-center text-sm text-muted">아직 쓴 관찰 기록이 없어요.</div>
        ) : (
          <>
            <ul className="space-y-3">{s.rows.map((r) => <RecordCard key={r.id} record={r} l={l} student={names.get(r.student_id)} />)}</ul>
            <ToastOnChange tone="error" value={s.error} />
            {s.hasMore ? <Button disabled={s.loadingMore} onClick={() => void s.more()}>{s.loadingMore ? "불러오는 중…" : "더 보기"}</Button> : null}
          </>
        )
      ) : null}
    </PageFrame>
  );
}
