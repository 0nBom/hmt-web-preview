"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Card } from "@/components/ui/Card";
import type { StudentSummary } from "@/lib/api/types";
import { StudentPhoto } from "./StudentPhoto";

/** 학생별 영역 현황 표(Figma 9번)와 같은 카드·머리글 스타일의 담당 학생 목록. */
export function StudentTable({ students, onDelete, busyId }: { students: StudentSummary[]; /** 있으면 줄마다 "삭제" 버튼을 보인다(학교 관리자) */ onDelete?: (student: StudentSummary) => void; busyId?: string | null }) {
  const [query, setQuery] = useState("");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.display_name.toLowerCase().includes(q) ||
        s.reference.toLowerCase().includes(q),
    );
  }, [students, query]);

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-3.5">
        <h2 className="text-base font-semibold text-ink">
          담당 학생 <span className="ml-1 text-[13px] font-normal text-muted">{visible.length}명</span>
        </h2>
        <label className="relative block">
          <span className="sr-only">이름, 참조 번호로 검색</span>
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="이름·참조 번호 검색"
            className="h-10 w-[240px] rounded-[10px] border border-line bg-surface pl-9 pr-3 text-[13px] text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-brand"
          />
        </label>
      </div>
      {visible.length === 0 ? (
        <p className="border-t border-line-soft px-4 py-8 text-center text-[13px] text-muted">
          ‘{query}’와 맞는 학생이 없어요.
        </p>
      ) : (
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="bg-th text-xs font-semibold text-muted">
              <th scope="col" className="px-4 py-3 text-left">이름</th>
              <th scope="col" className="px-4 py-3 text-left">학년·반·번호</th>
              <th scope="col" className="px-4 py-3 text-left">참조 번호</th>
              <th scope="col" className="px-4 py-3 text-right">관찰 기록</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((s, i) => (
              <tr key={`${s.id}-${i}`} className="border-t border-line-soft">
                <th scope="row" className="px-4 py-2.5 text-left text-sm font-semibold text-ink">
                  <span className="flex items-center gap-3">
                    <StudentPhoto studentId={s.id} photoId={s.photo_id} name={s.display_name} size="sm" />
                    {s.display_name}
                  </span>
                </th>
                <td className="px-4 py-3 text-ink-2">{s.grade ? `${s.grade}학년 ${s.class_no}반 ${s.student_no}번` : "-"}</td>
                <td className="px-4 py-3 font-mono text-xs text-ink-2">{s.reference}</td>
                <td className="px-4 py-2.5 text-right">
                  <Link href={`/students/${encodeURIComponent(s.id)}/observations`} aria-label={`${s.display_name} 관찰 기록 보기`} className="inline-flex h-8 items-center rounded-lg border border-line px-3 text-xs font-semibold text-brand-dark hover:bg-brand-row focus-visible:outline-2 focus-visible:outline-brand">기록 보기</Link>
                  {onDelete ? (
                    <button type="button" disabled={busyId != null} onClick={() => onDelete(s)} aria-label={`${s.display_name} 학생 삭제`} className="ml-1.5 inline-flex h-8 items-center rounded-lg border border-danger px-3 text-xs font-semibold text-danger hover:bg-danger-soft focus-visible:outline-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50">{busyId === s.id ? "삭제 중…" : "삭제"}</button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}
