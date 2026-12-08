"use client";

import { Download, FileSpreadsheet } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { TextField } from "@/components/ui/TextField";
import { useStudentRoster, type Source } from "@/hooks/useStudentRoster";
import { STUDENT_ROSTER_MAX } from "@/lib/api/types";
import { STUDENT_UPLOAD_MAX } from "@/lib/roster/students";
import { FileCard } from "./FileCard";
import { PhotoPicker } from "./PhotoPicker";

const SOURCES: { id: Source; label: string }[] = [
  { id: "file", label: "파일 올리기" },
  { id: "text", label: "직접 입력" },
];
const TEMPLATE = "학년,반,번호,이름\n1,1,1,홍길동\n1,1,2,김민수\n1,1,3,이서연\n";
const PAGE = 100;

function downloadTemplate() {
  // 엑셀에서 한글이 깨지지 않게 BOM을 붙인다.
  const url = URL.createObjectURL(new Blob(["﻿", TEMPLATE], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "학생_명단_양식.csv";
  a.click();
  URL.revokeObjectURL(url);
}

/** 학교 관리자가 학생 명단(학년·반·번호)을 올려 학교의 학생으로 확정하는 화면. */
export function StudentRosterView() {
  const s = useStudentRoster();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);

  const total = s.active.students.length;
  // 미리보기는 전체 명단에서 줄·학년·반·번호·이름으로 찾고 100명씩 나눠 보여 준다.
  const matched = useMemo(() => {
    const q = query.trim();
    if (!q) return s.active.students;
    return s.active.students.filter((r) => [r.line, `${r.grade}학년`, `${r.class_no}반`, `${r.student_no}번`, r.name ?? ""].some((v) => String(v).includes(q)) || `${r.grade}-${r.class_no}-${r.student_no}` === q);
  }, [s.active.students, query]);
  const pages = Math.max(1, Math.ceil(matched.length / PAGE));
  const at = Math.min(page, pages - 1);
  const shown = matched.slice(at * PAGE, at * PAGE + PAGE);

  return (
    <>
      <PageHeader
        title="학생 명단"
        description="학년·반·번호별 학생을 이 학교에 등록해요. 등록한 학생이 담임교사의 담당 학생과 사례회의 대상이 돼요."
      />
      <Notice title="이름은 선택이에요">
        학년·반·번호는 꼭 필요하고, 이름은 있으면 함께 보내서 같은 학생을 다시 올릴 때 이름이 다른지 확인해요. 파일과 명단은 이 브라우저에 저장하지 않아요.
      </Notice>
      {s.done !== null ? (
        <Notice tone="success" title={`${s.done.toLocaleString("ko-KR")}명을 등록했어요`}>
          사례회의에서 같은 학년·반·번호로 회의를 만들 수 있어요.
        </Notice>
      ) : null}
      {s.error ? (
        <Notice tone="error" title={s.error.title}>
          {s.error.message}
          {s.sent > 0 ? `\n${s.sent.toLocaleString("ko-KR")}명까지는 등록됐어요. 다시 누르면 나머지부터 이어서 올려요.` : ""}
        </Notice>
      ) : null}

      <Card>
        <CardHeader title="명단 입력" aside={`${total.toLocaleString("ko-KR")}명`} />
        <div className="space-y-4 px-[18px] pb-[18px]">
          <div role="tablist" aria-label="입력 방법" className="flex gap-2">
            {SOURCES.map((o) => (
              <button
                key={o.id}
                type="button"
                role="tab"
                aria-selected={s.source === o.id}
                disabled={s.busy}
                onClick={() => s.setSource(o.id)}
                className={`rounded-[10px] border px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                  s.source === o.id ? "border-brand bg-brand-row text-brand-dark" : "border-line bg-surface text-ink-2 hover:bg-canvas"
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>

          <div className="max-w-[200px]">
            <TextField id="academic-year" label="학년도" inputMode="numeric" placeholder="2026" maxLength={4} value={s.year} error={s.yearError} disabled={s.busy} onChange={(e) => s.setYear(e.target.value)} />
          </div>

          {s.source === "file" ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3 rounded-[12px] bg-canvas px-3.5 py-3">
                <FileSpreadsheet aria-hidden className="size-4 shrink-0 text-brand" />
                <p className="min-w-0 flex-1 text-xs leading-[18px] text-ink-2">
                  첫 시트(또는 CSV)에 <b>학년·반·번호</b> 열이 있어야 해요. <b>이름</b> 열은 있으면 함께 읽어요. 머리글이 없으면 앞의 세 열을 학년·반·번호로 읽어요.
                </p>
                <Button size="sm" onClick={downloadTemplate}>
                  <Download aria-hidden className="mr-1 size-3.5" />양식 받기
                </Button>
              </div>
              <FileCard
                icon={FileSpreadsheet}
                title="학생 명단 (XLSX·CSV)"
                description="학년·반·번호 열이 있는 파일 · 1 MiB 이하"
                accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                file={s.file}
                error={s.fileError}
                disabled={s.busy || s.reading}
                onChange={(f) => void s.choose(f)}
              />
              {s.reading ? <p role="status" className="text-xs text-muted">파일을 읽는 중이에요…</p> : null}
              {s.usedColumns.length > 0 ? <p className="text-xs text-muted">읽은 열: {s.usedColumns.join(" · ")}{s.ignoredColumns > 0 ? ` (그 밖의 열 ${s.ignoredColumns}개는 읽지 않았어요)` : ""}</p> : null}
            </div>
          ) : (
            <div>
              <label htmlFor="students" className="mb-1.5 block text-[13px] font-semibold text-ink">학생 (한 줄에 한 명, 학년 반 번호 [이름])</label>
              <textarea
                id="students"
                rows={8}
                disabled={s.busy}
                className="w-full rounded-[10px] border border-line bg-surface px-3.5 py-2.5 font-mono text-sm text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-brand"
                placeholder={"1 1 1 홍길동\n1 1 2 김민수\n1 1 3"}
                value={s.text}
                onChange={(e) => s.setText(e.target.value)}
              />
              <p className="mt-1 text-xs text-muted">공백·쉼표로 나눠요. 이름은 뒤에 붙이고, `1-1-1`처럼 하이픈만 쓴 형식도 읽어요.</p>
            </div>
          )}

          <PhotoPicker files={s.photos} match={s.photoMatch} total={total} disabled={s.busy} preparing={s.preparing} onChange={s.setPhotos} />

          {s.active.errors.length > 0 ? (
            <Notice tone="warn" title={`확인해 주세요 (${s.active.errors.length}건)`}>
              {s.active.errors.slice(0, 8).join("\n")}
              {s.active.errors.length > 8 ? `\n…외 ${s.active.errors.length - 8}건` : ""}
            </Notice>
          ) : null}

          {total > 0 ? (
            <div className="overflow-hidden rounded-[12px] border border-line">
              <p className="bg-th px-3.5 py-2 text-xs font-semibold text-muted">
                미리보기 · {s.classes.length}개 학급{total > STUDENT_ROSTER_MAX ? ` · ${STUDENT_ROSTER_MAX}명씩 나눠 올려요` : ""}
              </p>
              <ul className="flex flex-wrap gap-1.5 border-b border-line-soft px-3.5 py-2.5">
                {s.classes.slice(0, 40).map((c) => (
                  <li key={`${c.grade}-${c.class_no}`} className="rounded-md bg-brand-soft px-2 py-0.5 text-[11px] font-bold text-brand-dark">
                    {c.grade}학년 {c.class_no}반 {c.count}명
                  </li>
                ))}
                {s.classes.length > 40 ? <li className="text-[11px] text-muted">…외 {s.classes.length - 40}개 학급</li> : null}
              </ul>
              <div className="max-h-[260px] overflow-auto">
                <table className="w-full border-collapse text-[13px]">
                  <thead className="sticky top-0">
                    <tr className="bg-th text-xs font-semibold text-muted">
                      {["줄", "학년", "반", "번호", "이름", "사진"].map((h) => (
                        <th key={h} scope="col" className="px-3.5 py-2 text-left">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((r) => (
                      <tr key={r.line} className="border-t border-line-soft">
                        <td className="px-3.5 py-1.5 text-xs text-muted">{r.line}</td>
                        <td className="px-3.5 py-1.5">{r.grade}</td>
                        <td className="px-3.5 py-1.5">{r.class_no}</td>
                        <td className="px-3.5 py-1.5">{r.student_no}</td>
                        <td className="px-3.5 py-1.5 text-ink-2">{r.name ?? "—"}</td>
                        <td className="px-3.5 py-1.5 text-xs text-muted">{s.photoMatch.byLine.has(r.line) ? "있음" : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t border-line-soft px-3.5 py-2 text-xs text-muted">
                <input
                  type="search"
                  aria-label="미리보기 검색"
                  placeholder="줄·학년·반·번호·이름 검색"
                  value={query}
                  onChange={(e) => { setQuery(e.target.value); setPage(0); }}
                  className="min-w-0 flex-1 rounded-md border border-line bg-surface px-2 py-1 text-xs text-ink focus-visible:outline-2 focus-visible:outline-brand"
                />
                <span>{query.trim() ? `검색 ${matched.length.toLocaleString("ko-KR")}명 / ` : ""}전체 {total.toLocaleString("ko-KR")}명을 올려요</span>
                {pages > 1 ? (
                  <span className="flex items-center gap-1">
                    <button type="button" disabled={at === 0} onClick={() => setPage(at - 1)} className="rounded border border-line px-2 py-0.5 disabled:opacity-40">이전</button>
                    <span>{at + 1}/{pages}</span>
                    <button type="button" disabled={at >= pages - 1} onClick={() => setPage(at + 1)} className="rounded border border-line px-2 py-0.5 disabled:opacity-40">다음</button>
                  </span>
                ) : null}
              </div>
            </div>
          ) : null}

          {total > STUDENT_UPLOAD_MAX ? null : (
            <label className="flex items-start gap-2 text-[13px] text-ink">
              <input type="checkbox" className="mt-0.5 size-4 accent-brand" checked={s.confirmed} disabled={s.busy || total === 0} onChange={(e) => s.setConfirmed(e.target.checked)} />
              <span>입력한 학생이 이 학교의 실제 학적과 같은지 확인했고, 명단으로 확정해요.</span>
            </label>
          )}
          <Button variant="primary" disabled={!s.ready} onClick={() => void s.submit()}>
            {s.busy ? s.preparing ? "사진 줄이는 중…" : `올리는 중… ${s.sent.toLocaleString("ko-KR")}/${total.toLocaleString("ko-KR")}` : s.sent > 0 ? "이어서 올리기" : "명단 확정하기"}
          </Button>
        </div>
      </Card>
    </>
  );
}
