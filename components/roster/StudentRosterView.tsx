"use client";

import { FileSpreadsheet, FileText } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ToastOnChange } from "@/components/ui/ToastOnChange";
import { Card, CardHeader } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { TextField } from "@/components/ui/TextField";
import { useStudentRoster } from "@/hooks/useStudentRoster";
import type { LocalRosterIssue } from "@/lib/api/types";
import { FileCard } from "./FileCard";
import { StudentAddForm } from "./StudentAddForm";
import { createMatcher } from "@/lib/search/hangul";

const PAGE = 100;
const ISSUE_TEXT: Record<LocalRosterIssue["code"], string> = {
  NAME_MISMATCH: "XLSX와 PDF의 이름이 달라요",
  NOT_IN_PDF: "PDF 명단에 없는 학생이에요",
};
const slotText = ([g, c, n]: LocalRosterIssue["slot"]) => `${g}학년 ${c}반 ${n}번`;

/** 학교 관리자가 학생 명렬표(XLSX·PDF, 사진 포함)를 올려 미리보기로 확인하고 학교의 학생으로 확정하는 화면. */
export function StudentRosterView({ embedded = false }: { embedded?: boolean } = {}) {
  const s = useStudentRoster();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const p = s.preview;
  const disabled = s.busy !== null;

  // 미리보기는 학년·반·번호·이름으로 찾고 100명씩 나눠 보여 준다.
  const matched = useMemo(() => {
    const rows = p?.rows ?? [];
    const q = query.trim();
    if (!q) return rows;
    const match = createMatcher(q);
    return rows.filter((r) => match([`${r.grade}학년`, `${r.classroom}반`, `${r.number}번`, r.name]) || `${r.grade}-${r.classroom}-${r.number}` === q);
  }, [p, query]);
  const pages = Math.max(1, Math.ceil(matched.length / PAGE));
  const at = Math.min(page, pages - 1);
  const shown = matched.slice(at * PAGE, at * PAGE + PAGE);

  return (
    <>
      <PageHeader section={embedded} id={embedded ? "roster" : undefined}
        title={embedded ? "학생 명단 올리기" : "학생 명단"}
        description="학교의 명렬표 파일을 올려 학생과 사진을 한 번에 등록해요. 등록한 학생이 담임교사의 담당 학생과 사례회의 대상이 돼요."
      />
      <Notice title="개발 서버 시연용 기능이에요">
        이 명단 등록은 개발 서버에서만 동작하는 시연 기능이에요. 시연에는 가상 명단을 써 주세요. 파일은 서버가 읽고, 이 브라우저에는 저장하지 않아요.
      </Notice>
      <ToastOnChange
        tone="success"
        value={s.saved}
        format={(r) => ({ title: `${r.saved.toLocaleString("ko-KR")}명을 등록했어요`, message: `사진 ${r.photos_imported.toLocaleString("ko-KR")}장을 함께 가져왔어요. 사례회의에서 같은 학년·반·번호로 회의를 만들 수 있어요.` })}
      />
      <ToastOnChange tone="error" value={s.error} />

      <Card>
        <CardHeader title="명렬표 파일" />
        <div className="space-y-4 px-[18px] pb-[18px]">
          <div className="max-w-[200px]">
            <TextField id="academic-year" label="학년도" inputMode="numeric" placeholder="2026" maxLength={4} value={s.year} error={s.yearError} disabled={disabled} onChange={(e) => s.setYear(e.target.value)} />
          </div>
          <FileCard
            icon={FileSpreadsheet}
            title="명렬표 XLSX"
            description="셀에 사진이 들어 있고 아래에 ‘번호번 성명’이 적힌 엑셀 · 16 MiB 이하"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            file={s.xlsx}
            error={s.fileErrors.xlsx}
            disabled={disabled}
            onChange={(f) => s.choose("xlsx", f)}
          />
          <FileCard
            icon={FileText}
            title="학생 명렬 PDF (선택)"
            description="텍스트형 PDF · XLSX와 함께 올리면 PDF 명단을 기준으로 사진을 이어 줘요 · 16 MiB 이하"
            accept=".pdf,application/pdf"
            file={s.pdf}
            error={s.fileErrors.pdf}
            disabled={disabled}
            onChange={(f) => s.choose("pdf", f)}
          />
          <p className="text-xs text-muted">XLSX와 PDF 중 하나만 올려도 돼요. 사진은 XLSX 셀에 삽입된 사진을 가져와요.</p>
          <Button disabled={!s.canPreview} onClick={() => void s.runPreview()}>
            {s.busy === "preview" ? "확인하는 중…" : "미리보기"}
          </Button>
        </div>
      </Card>

      {p ? (
        <Card>
          <CardHeader title="미리보기" aside={`학생 ${p.students.toLocaleString("ko-KR")}명 · 사진 ${p.photos.toLocaleString("ko-KR")}장`} />
          <div className="space-y-4 px-[18px] pb-[18px]">
            {p.issues.length > 0 ? (
              <Notice tone={p.can_commit ? "warn" : "error"} title={`확인해 주세요 (${p.issues.length}건)`}>
                {p.issues.slice(0, 10).map((i) => `${slotText(i.slot)}: ${ISSUE_TEXT[i.code] ?? i.code}`).join("\n")}
                {p.issues.length > 10 ? `\n…외 ${p.issues.length - 10}건` : ""}
                {p.can_commit ? "" : "\n문제를 고친 파일을 다시 올려 주세요."}
              </Notice>
            ) : null}
            {p.photos < p.students ? <p className="text-xs text-muted">사진이 없는 학생 {(p.students - p.photos).toLocaleString("ko-KR")}명은 사진 없이 등록돼요.</p> : null}

            <div className="overflow-hidden rounded-[12px] border border-line">
              <div className="flex items-center justify-between gap-3 bg-th px-3.5 py-2">
                <p className="text-xs font-semibold text-muted">{matched.length.toLocaleString("ko-KR")}명</p>
                <input
                  type="search"
                  aria-label="학년·반·번호·이름 검색"
                  placeholder="학년·반·번호·이름 검색"
                  value={query}
                  onChange={(e) => { setQuery(e.target.value); setPage(0); }}
                  className="w-52 rounded-[8px] border border-line bg-surface px-2.5 py-1 text-xs text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-brand"
                />
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs text-muted">
                    {["학년", "반", "번호", "이름", "사진"].map((h) => <th key={h} scope="col" className="px-3.5 py-2 font-semibold">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r) => (
                    <tr key={`${r.grade}-${r.classroom}-${r.number}`} className="border-b border-line last:border-0">
                      <td className="px-3.5 py-2">{r.grade}</td>
                      <td className="px-3.5 py-2">{r.classroom}</td>
                      <td className="px-3.5 py-2">{r.number}</td>
                      <td className="px-3.5 py-2 text-ink">{r.name}</td>
                      <td className="px-3.5 py-2 text-muted">{r.has_photo ? "있음" : "없음"}</td>
                    </tr>
                  ))}
                  {shown.length === 0 ? <tr><td colSpan={5} className="px-3.5 py-6 text-center text-muted">찾는 학생이 없어요.</td></tr> : null}
                </tbody>
              </table>
              {pages > 1 ? (
                <div className="flex items-center justify-center gap-3 border-t border-line px-3.5 py-2 text-xs text-muted">
                  <button type="button" disabled={at === 0} onClick={() => setPage(at - 1)} className="font-semibold text-brand disabled:text-muted">이전</button>
                  {at + 1} / {pages}
                  <button type="button" disabled={at >= pages - 1} onClick={() => setPage(at + 1)} className="font-semibold text-brand disabled:text-muted">다음</button>
                </div>
              ) : null}
            </div>

            <Button disabled={!p.can_commit || disabled} onClick={() => void s.confirm()}>
              {s.busy === "commit" ? "등록하는 중…" : `${p.students.toLocaleString("ko-KR")}명 등록 확정`}
            </Button>
          </div>
        </Card>
      ) : null}

      <StudentAddForm />
    </>
  );
}
