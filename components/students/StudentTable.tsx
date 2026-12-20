"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { SortHeader } from "@/components/ui/SortHeader";
import { useSort } from "@/hooks/useSort";
import type { StudentSummary } from "@/lib/api/types";
import { StudentPhoto } from "./StudentPhoto";
import { createMatcher } from "@/lib/search/hangul";

/** 학생별 영역 현황 표(Figma 9번)와 같은 카드·머리글 스타일의 담당 학생 목록. */
const SORT = {
  name: (s: StudentSummary) => s.display_name,
  place: (s: StudentSummary) => [s.grade, s.class_no, s.student_no],
  ref: (s: StudentSummary) => s.reference,
};

const select = "h-10 rounded-[10px] border border-line bg-surface px-3 text-[13px] text-ink focus-visible:outline-2 focus-visible:outline-brand";

export function StudentTable({ students, onDelete, onDeletePhoto, busyId }: { students: StudentSummary[]; /** 있으면 줄마다 "삭제" 버튼을 보인다(학교 관리자) */ onDelete?: (student: StudentSummary) => void; /** 있으면 사진이 있는 줄에 "사진 삭제" 버튼을 보인다(학교 관리자) */ onDeletePhoto?: (student: StudentSummary) => void; busyId?: string | null }) {
  const [query, setQuery] = useState("");
  const [grade, setGrade] = useState("");
  const [classNo, setClassNo] = useState("");

  const grades = useMemo(() => [...new Set(students.map((s) => s.grade).filter((g): g is number => !!g))].sort((a, b) => a - b), [students]);
  const classes = useMemo(
    () => [...new Set(students.filter((s) => !grade || String(s.grade) === grade).map((s) => s.class_no).filter((c): c is number => !!c))].sort((a, b) => a - b),
    [students, grade],
  );
  const filtering = !!(query.trim() || grade || classNo);

  const matched = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = createMatcher(q);
    return students.filter(
      (s) =>
        (!grade || String(s.grade) === grade) &&
        (!classNo || String(s.class_no) === classNo) &&
        (!q || match(s.display_name) || s.reference.toLowerCase().includes(q)),
    );
  }, [students, query, grade, classNo]);
  // 처음에는 학년·반·번호 순으로 보인다.
  const { sorted: visible, sort, toggle } = useSort<StudentSummary, keyof typeof SORT>(matched, SORT, { key: "place", dir: "asc" });
  const dirOf = (k: keyof typeof SORT) => (sort?.key === k ? sort.dir : null);
  const resetFilters = () => { setQuery(""); setGrade(""); setClassNo(""); };

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-3.5">
        <h2 className="text-base font-semibold text-ink">
          학생 <span className="ml-1 text-[13px] font-normal text-muted">{filtering ? `${visible.length}명 / 전체 ${students.length}명` : `${visible.length}명`}</span>
        </h2>
        <div className="flex flex-wrap items-center gap-2">
        {grades.length > 0 ? (
          <>
            <label>
              <span className="sr-only">학년</span>
              <select value={grade} onChange={(e) => { setGrade(e.target.value); setClassNo(""); }} className={select}>
                <option value="">전체 학년</option>
                {grades.map((g) => <option key={g} value={g}>{g}학년</option>)}
              </select>
            </label>
            <label>
              <span className="sr-only">반</span>
              <select value={classNo} onChange={(e) => setClassNo(e.target.value)} className={select}>
                <option value="">전체 반</option>
                {classes.map((c) => <option key={c} value={c}>{c}반</option>)}
              </select>
            </label>
          </>
        ) : null}
        <label className="relative block">
          <span className="sr-only">이름, 참조 번호로 검색</span>
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="이름·참조 번호 검색"
            className="h-10 w-[200px] rounded-[10px] border border-line bg-surface pl-9 pr-3 text-[13px] text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-brand"
          />
        </label>
        </div>
      </div>
      {visible.length === 0 ? (
        <div className="border-t border-line-soft px-4 py-8 text-center text-[13px] text-muted">
          <p>조건에 맞는 학생이 없어요.</p>
          {filtering ? <button type="button" onClick={resetFilters} className="mt-2 font-semibold text-brand underline-offset-2 hover:underline">검색·필터 지우기</button> : null}
        </div>
      ) : (
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="bg-th text-xs font-semibold text-muted">
              <SortHeader label="이름" dir={dirOf("name")} onSort={() => toggle("name")} />
              <SortHeader label="학년·반·번호" dir={dirOf("place")} onSort={() => toggle("place")} />
              <SortHeader label="참조 번호" dir={dirOf("ref")} onSort={() => toggle("ref")} />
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
                  {onDeletePhoto && s.photo_id ? (
                    <button type="button" disabled={busyId != null} onClick={() => onDeletePhoto(s)} aria-label={`${s.display_name} 학생 사진 삭제`} className="ml-1.5 inline-flex h-8 items-center rounded-lg border border-line px-3 text-xs font-semibold text-ink-2 hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50">사진 삭제</button>
                  ) : null}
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
