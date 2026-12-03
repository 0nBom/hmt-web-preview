"use client";

import { Download, FileSpreadsheet } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { TextField } from "@/components/ui/TextField";
import { currentSchoolYear, useStudentRoster, type Source } from "@/hooks/useStudentRoster";
import { STUDENT_ROSTER_MAX } from "@/lib/api/types";
import { STUDENT_UPLOAD_MAX } from "@/lib/roster/students";
import { FileCard } from "./FileCard";

const SOURCES: { id: Source; label: string }[] = [
  { id: "file", label: "파일 올리기" },
  { id: "text", label: "직접 입력" },
];
const TEMPLATE = "학년,반,번호\n1,1,1\n1,1,2\n1,1,3\n";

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
  const { setYear } = s;

  // 학년도 기본값은 올해(3월 시작). 날짜는 렌더가 아니라 마운트 뒤에 정한다.
  useEffect(() => {
    const t = setTimeout(() => setYear(String(currentSchoolYear())), 0);
    return () => clearTimeout(t);
  }, [setYear]);

  const total = s.active.students.length;
  const shown = s.active.students.slice(0, 100);

  return (
    <>
      <PageHeader
        title="학생 명단"
        description="학년·반·번호별 학생을 이 학교에 등록해요. 등록한 학생이 담임교사의 담당 학생과 사례회의 대상이 돼요."
      />
      <Notice title="이름은 올리지 않아요">
        서버의 학생 명단에는 학년·반·번호만 들어가요. 파일에 이름 열이 있어도 읽지 않고, 파일과 명단은 이 브라우저에 저장하지 않아요.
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
                  첫 시트(또는 CSV)에 <b>학년·반·번호</b> 열이 있어야 해요. 머리글이 없으면 앞의 세 열을 학년·반·번호로 읽어요.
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
              {s.ignoredColumns > 0 ? <p className="text-xs text-muted">학년·반·번호 밖의 열 {s.ignoredColumns}개는 읽지 않았어요.</p> : null}
            </div>
          ) : (
            <div>
              <label htmlFor="students" className="mb-1.5 block text-[13px] font-semibold text-ink">학생 (한 줄에 한 명, 학년 반 번호)</label>
              <textarea
                id="students"
                rows={8}
                disabled={s.busy}
                className="w-full rounded-[10px] border border-line bg-surface px-3.5 py-2.5 font-mono text-sm text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-brand"
                placeholder={"1 1 1\n1 1 2\n1 1 3"}
                value={s.text}
                onChange={(e) => s.setText(e.target.value)}
              />
              <p className="mt-1 text-xs text-muted">공백·쉼표·하이픈으로 나눠요.</p>
            </div>
          )}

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
                      {["줄", "학년", "반", "번호"].map((h) => (
                        <th key={h} scope="col" className="px-3.5 py-2 text-left">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((r) => (
                      <tr key={`${r.grade}-${r.class_no}-${r.student_no}`} className="border-t border-line-soft">
                        <td className="px-3.5 py-1.5 text-xs text-muted">{r.line}</td>
                        <td className="px-3.5 py-1.5">{r.grade}</td>
                        <td className="px-3.5 py-1.5">{r.class_no}</td>
                        <td className="px-3.5 py-1.5">{r.student_no}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {total > shown.length ? <p className="border-t border-line-soft px-3.5 py-2 text-xs text-muted">앞의 {shown.length}명만 보여요. 전체 {total.toLocaleString("ko-KR")}명을 올려요.</p> : null}
            </div>
          ) : null}

          {total > STUDENT_UPLOAD_MAX ? null : (
            <label className="flex items-start gap-2 text-[13px] text-ink">
              <input type="checkbox" className="mt-0.5 size-4 accent-brand" checked={s.confirmed} disabled={s.busy || total === 0} onChange={(e) => s.setConfirmed(e.target.checked)} />
              <span>입력한 학생이 이 학교의 실제 학적과 같은지 확인했고, 명단으로 확정해요.</span>
            </label>
          )}
          <Button variant="primary" disabled={!s.ready} onClick={() => void s.submit()}>
            {s.busy ? `올리는 중… ${s.sent.toLocaleString("ko-KR")}/${total.toLocaleString("ko-KR")}` : s.sent > 0 ? "이어서 올리기" : "명단 확정하기"}
          </Button>
        </div>
      </Card>
    </>
  );
}
