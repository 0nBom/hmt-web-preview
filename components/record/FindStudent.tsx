"use client";

import { useState } from "react";
import { ChevronLeft, Search, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { StudentPhoto } from "@/components/students/StudentPhoto";
import { describeError } from "@/lib/api/errors";
import type { UseQueryResult } from "@tanstack/react-query";
import type { StudentSummary } from "@/lib/api/types";
import { classesOf, gradeColor, gradesOf, isPlaced, placeLabel, searchStudents, studentsOfClass, type GradeColorMap } from "@/lib/record/grades";
import { createMatcher } from "@/lib/search/hangul";

type Load = Pick<UseQueryResult<StudentSummary[]>, "data" | "isPending" | "isError" | "isSuccess" | "error" | "refetch">;

const EMPTY_STUDENTS: StudentSummary[] = [];

function SearchBox({ value, onChange, placeholder, autoFocus }: { value: string; onChange: (v: string) => void; placeholder: string; autoFocus?: boolean }) {
  return (
    <label className="flex h-11 items-center gap-2 rounded-xl border border-app-line bg-surface px-3 focus-within:outline-2 focus-within:outline-app-primary">
      <Search aria-hidden className="size-4 shrink-0 text-app-ink-3" />
      <input autoFocus={autoFocus} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label="학생 검색" className="min-w-0 flex-1 bg-transparent text-sm text-app-ink outline-none placeholder:text-placeholder" />
      {value ? (
        <button type="button" aria-label="검색어 지우기" onClick={() => onChange("")} className="text-app-ink-3"><X aria-hidden className="size-4" /></button>
      ) : null}
    </label>
  );
}

function ResultRow({ s, onPick }: { s: StudentSummary; onPick: (s: StudentSummary) => void }) {
  return (
    <li>
      <button type="button" onClick={() => onPick(s)} className="flex w-full items-center gap-3 rounded-xl border border-app-line bg-surface px-3 py-2.5 text-left">
        <StudentPhoto studentId={s.id} photoId={s.photo_id} name={s.display_name} size="sm" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-app-ink">{s.display_name}</span>
          {isPlaced(s) ? <span className="block text-xs text-app-ink-3">{placeLabel(s)}</span> : null}
        </span>
      </button>
    </li>
  );
}

/** 1단계 학생 찾기: 검색 → 학년 색 → 반 → 반 사진 그리드. 앱의 record 탭 · find 화면과 같은 순서. */
export function FindStudent({ data, colors, configuredGrades, onPick }: { data: Load; colors: GradeColorMap; configuredGrades: number[]; onPick: (s: StudentSummary) => void }) {
  const [query, setQuery] = useState("");
  const [grade, setGrade] = useState<number | null>(null);
  const [classNo, setClassNo] = useState<number | null>(null);
  const [classQuery, setClassQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const students = data.data ?? EMPTY_STUDENTS;
  const loadError = data.isError ? describeError(data.error) : null;
  const hasPlaced = students.some(isPlaced);

  const status =
    data.isPending ? <p role="status" className="py-8 text-center text-[13px] text-app-ink-3">교내 학생을 불러오는 중이에요…</p>
    : loadError?.needsSession ? <p role="status" className="py-8 text-center text-[13px] text-app-ink-3">로그인이 필요해요. 다시 로그인한 뒤 목록을 불러와 주세요.</p>
    : loadError ? (
      <div className="space-y-2 py-4">
        <Notice tone="error" title={loadError.title}>{loadError.message}</Notice>
        <Button size="sm" onClick={() => void data.refetch()}>다시 불러오기</Button>
      </div>
    )
    : data.isSuccess && !hasPlaced ? <p role="status" className="py-8 text-center text-[13px] leading-5 text-app-ink-3">볼 수 있는 학생이 아직 없어요. 학교 관리자에게 학생 목록 권한을 확인해주세요.</p>
    : null;

  // 반 사진 그리드
  if (grade !== null && classNo !== null) {
    const color = gradeColor(grade, colors);
    const all = studentsOfClass(students, grade, classNo);
    const q = classQuery.trim();
    const match = createMatcher(q);
    const shown = q ? all.filter((s) => match(s.display_name) || String(s.student_no) === q) : all;
    return (
      <div>
        <div className="flex items-center gap-2 px-3 py-2.5" style={{ backgroundColor: color.bg, color: color.fg }}>
          <button type="button" aria-label="반 목록으로" onClick={() => { setClassNo(null); setClassQuery(""); setSearching(false); }} className="-ml-1 rounded-md p-1">
            <ChevronLeft aria-hidden className="size-5" />
          </button>
          <p className="flex-1 text-[15px] font-bold">{grade}학년 {classNo}반 · {all.length}명</p>
          <button type="button" aria-label="반 안에서 검색" aria-pressed={searching} onClick={() => { setSearching(!searching); setClassQuery(""); }} className="rounded-md p-1">
            <Search aria-hidden className="size-5" />
          </button>
        </div>
        <div className="space-y-3 px-3 py-3">
          {searching ? <SearchBox value={classQuery} onChange={setClassQuery} placeholder="이름 또는 번호" /> : null}
          {status ?? (shown.length === 0 ? (
            <p role="status" className="py-8 text-center text-[13px] text-app-ink-3">{all.length === 0 ? "이 반에 등록된 학생이 없어요." : "찾는 학생이 없어요."}</p>
          ) : (
            <ul className="grid grid-cols-4 gap-2">
              {shown.map((s) => (
                <li key={s.id}>
                  <button type="button" onClick={() => onPick(s)} className="block w-full text-center">
                    <StudentPhoto studentId={s.id} photoId={s.photo_id} name={s.display_name} shape="card" />
                    <span className="mt-1 block truncate text-xs font-semibold text-app-ink">{s.student_no} {s.display_name}</span>
                  </button>
                </li>
              ))}
            </ul>
          ))}
          <p className="text-center text-xs text-app-ink-3">사진은 이 화면에서만 보여요. 기록할 학생을 눌러 주세요.</p>
        </div>
      </div>
    );
  }

  const results = query.trim() ? searchStudents(students, query) : null;
  return (
    <div className="space-y-4 px-3 py-4">
      <SearchBox autoFocus value={query} onChange={setQuery} placeholder="이름 또는 학번 (예: 20312)" />
      {results ? (
        results.length === 0 ? <p role="status" className="py-8 text-center text-[13px] text-app-ink-3">찾는 학생이 없어요.</p>
        : <ul className="space-y-2">{results.map((s) => <ResultRow key={s.id} s={s} onPick={onPick} />)}</ul>
      ) : status ? status : grade === null ? (
        <>
          {configuredGrades.length === 0 ? (
            <>
              <p className="text-[15px] font-bold text-app-ink">학년을 골라 주세요</p>
              <p className="text-xs text-app-ink-3">학교에서 학년별 색을 따로 정하지 않았어요. 위 검색창에서 이름이나 학번으로 바로 찾을 수도 있어요.</p>
            </>
          ) : <p className="text-[15px] font-bold text-app-ink">체육복이나 명찰 색을 골라주세요</p>}
          <ul className="space-y-2.5">
            {gradesOf(students, configuredGrades).map((g) => {
              const c = gradeColor(g, colors);
              return (
                <li key={g}>
                  <button type="button" onClick={() => setGrade(g)} className="flex h-20 w-full items-center justify-between rounded-2xl px-5 text-left" style={{ backgroundColor: c.bg, color: c.fg }}>
                    <span className="text-lg font-bold">{g}학년</span>
                    {c.name ? <span className="text-[13px] font-semibold opacity-90">{c.name}</span> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <>
          <button type="button" onClick={() => setGrade(null)} className="flex items-center gap-1 text-[13px] font-semibold text-app-ink-2">
            <ChevronLeft aria-hidden className="size-4" />학년 다시 고르기
          </button>
          <p className="text-[15px] font-bold text-app-ink">{grade}학년 몇 반인가요?</p>
          {classesOf(students, grade).length === 0 ? <p role="status" className="py-6 text-center text-[13px] text-app-ink-3">이 학년에 등록된 반이 없어요.</p> : null}
          <ul className="grid grid-cols-3 gap-2">
            {classesOf(students, grade).map((c) => (
              <li key={c}>
                <button type="button" onClick={() => setClassNo(c)} className="h-12 w-full rounded-xl border-2 text-[15px] font-bold text-app-ink" style={{ borderColor: gradeColor(grade, colors).bg }}>{c}반</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
