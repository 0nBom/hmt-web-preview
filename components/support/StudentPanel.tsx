"use client";

import { User } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { statusOf } from "@/lib/support/meetings";
import { useSupportStore } from "@/lib/support/store";
import type { DetectedStudent } from "@/lib/support/types";
import { statusText, tierText } from "./StatusBadge";
import { useSupportPaths } from "./useSupportPaths";

/** 목록에서 고른 학생의 요약. 기록자는 직무만 보이고 메모 원문은 없다. */
export function StudentPanel({ student }: { student: DetectedStudent | null }) {
  const router = useRouter();
  const paths = useSupportPaths();
  const meeting = useSupportStore((s) => (student ? s.meetings[student.id] : null));
  if (!student || !meeting) {
    return (
      <Card className="p-[18px]">
        <p className="py-10 text-center text-[13px] text-muted">목록에서 학생을 고르면 요약이 보여요.</p>
      </Card>
    );
  }
  const status = statusOf(student, meeting);
  const recent = [...student.records]
    .sort((a, b) => b.date.m * 100 + b.date.d - (a.date.m * 100 + a.date.d))
    .slice(0, 3);

  return (
    <Card className="p-[18px]">
      <div className="flex items-start gap-3">
        <div aria-hidden className="flex h-14 w-11 shrink-0 items-end justify-center overflow-hidden rounded-[8px] bg-[#dde7e4]">
          <User className="size-9 text-muted" strokeWidth={1.5} />
        </div>
        <div>
          <h2 className="text-lg font-bold leading-[25px] text-ink">{student.name}</h2>
          <p className="text-[13px] text-muted">
            {student.grade}학년 {student.classNo}반 · {statusText(status)}
          </p>
        </div>
      </div>
      <p className="mt-3.5 text-[13px] leading-5 text-ink-2">{student.reason}</p>
      <dl className="mt-3 flex items-center justify-between rounded-[10px] bg-th px-3 py-2.5 text-[13px]">
        <dt className="text-muted">지원 단계</dt>
        <dd className="font-bold text-ink">{tierText(status)}</dd>
      </dl>

      <h3 className="mt-4 text-sm font-semibold text-ink">관찰 기록 (최근순)</h3>
      <ul className="mt-2 flex flex-col gap-2">
        {recent.map((r, i) => (
          <li key={i} className="flex items-center gap-2 text-[13px]">
            <span className="rounded-[6px] bg-brand-soft px-1.5 text-[11px] font-bold leading-[14px] text-brand-dark">{r.code}</span>
            <span className="min-w-0 flex-1 truncate text-ink">{r.label}</span>
            <span className="shrink-0 text-muted">
              {r.date.m}/{r.date.d} {r.role}
            </span>
          </li>
        ))}
      </ul>

      <p className="mt-3.5 rounded-[12px] bg-lime-soft px-3 py-3 text-[13px] leading-[21px] text-lime-deep">
        <b>강점</b>
        {student.strengths.length === 0
          ? " · 아직 기록된 강점이 없어요"
          : ` · ${student.strengths.map((x) => `${x.code} ${x.label}`).join(", ")}`}
      </p>

      <h3 className="mt-4 text-sm font-semibold text-ink">학년별 이력</h3>
      <ul className="mt-2 flex flex-col gap-1.5">
        {student.history.map((h, i) => (
          <li key={h.year} className="flex items-center justify-between gap-3 rounded-[8px] bg-th px-2.5 py-2 text-[13px]">
            <b className="font-semibold text-ink">{h.year}</b>
            <span className="text-ink-2">
              {i === 0 && !student.priorTier ? `${h.short} · ${statusText(status)}` : h.short}
            </span>
          </li>
        ))}
      </ul>

      <Button
        variant="primary"
        className="mt-5 w-full"
        onClick={() => router.push(paths.material(student.id))}
      >
        사례회의 · 회의자료 만들기
      </Button>
    </Card>
  );
}
