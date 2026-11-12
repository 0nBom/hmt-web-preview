"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Card } from "@/components/ui/Card";
import type { StudentSummary } from "@/lib/cloud/types";
import { StudentPhoto, type PhotoResult } from "./StudentPhoto";

/** 학생별 영역 현황 표(Figma 9번)와 같은 카드·머리글 스타일의 담당 학생 목록. */
export function StudentTable({
  students,
  photoVersion,
  onPhoto,
}: {
  students: StudentSummary[];
  photoVersion: number;
  onPhoto: (id: string, result: PhotoResult) => void;
}) {
  const [query, setQuery] = useState("");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.display_name.toLowerCase().includes(q) ||
        s.reference.toLowerCase().includes(q) ||
        String(s.number ?? "") === q,
    );
  }, [students, query]);

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-3.5">
        <h2 className="text-base font-semibold text-ink">
          담당 학생 <span className="ml-1 text-[13px] font-normal text-muted">{visible.length}명</span>
        </h2>
        <label className="relative block">
          <span className="sr-only">이름, 번호, 참조 번호로 검색</span>
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="이름·번호·참조 번호 검색"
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
              <th scope="col" className="w-16 px-4 py-3 text-left">번호</th>
              <th scope="col" className="w-20 px-4 py-3 text-left">사진</th>
              <th scope="col" className="px-4 py-3 text-left">학년·반</th>
              <th scope="col" className="px-4 py-3 text-left">이름</th>
              <th scope="col" className="px-4 py-3 text-left">참조 번호</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((s) => (
              <tr key={s.id} className="border-t border-line-soft">
                <td className="px-4 py-3 font-bold text-ink">{s.number ?? "-"}</td>
                <td className="px-4 py-2">
                  <StudentPhoto id={s.id} name={s.display_name} version={photoVersion} onResult={onPhoto} />
                </td>
                <td className="px-4 py-3 text-ink-2">
                  {s.grade && s.classroom ? `${s.grade}학년 ${s.classroom}반` : "-"}
                </td>
                <th scope="row" className="px-4 py-3 text-left text-sm font-semibold text-ink">
                  {s.display_name}
                </th>
                <td className="px-4 py-3 font-mono text-xs text-ink-2">{s.reference}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}
