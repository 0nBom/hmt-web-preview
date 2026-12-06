"use client";

import { Download, FileSpreadsheet } from "lucide-react";
import { Fragment, useState } from "react";
import { CopyButton } from "@/components/platform/CopyButton";
import { FileCard } from "@/components/roster/FileCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { useStaffBulk } from "@/hooks/useStaffBulk";
import { downloadStaffImportSample } from "@/lib/api/endpoints";
import { describeError } from "@/lib/school/errors";
import { expiresText } from "@/lib/api/labels";
import { STAFF_BATCH_MAX, type StaffRole } from "@/lib/api/types";
import { RoleCheckList } from "./RoleCheckList";

const SAMPLE_NAME = "교직원_발급_양식.xlsx";

/**
 * 교직원 명렬(XLSX)로 한꺼번에 발급: ① 양식을 받아 채워 올리면 ② 줄마다 발급 여부·아이디·역할을 정하고 ③ 한 번에 발급한다.
 * 올린 파일과 발급 결과(활성화 코드)는 화면 메모리에만 있다.
 */
export function StaffBulkIssue({
  roles,
  labels,
  onIssued,
}: {
  roles: StaffRole[];
  labels: Record<string, string>;
  onIssued: () => void;
}) {
  const b = useStaffBulk(roles, onIssued);
  const [sampleError, setSampleError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [bulkRoles, setBulkRoles] = useState<string[]>([]);
  const nameOf = (id: string) => roles.find((r) => r.id === id)?.name;

  async function downloadSample() {
    setSampleError(null);
    try {
      const blob = await downloadStaffImportSample();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = SAMPLE_NAME;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      const d = describeError(e);
      setSampleError(`${d.title} ${d.message}`);
    }
  }

  if (b.step === "done" && b.result) {
    const r = b.result;
    const all = r.accounts.map((a) => `${a.login_id}\t${a.activation_code}`).join("\n");
    return (
      <Card className="border-brand p-[18px]" role="status">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-brand-dark">{r.issued_count}명을 발급했어요</h2>
            <p className="mt-0.5 text-xs text-muted">활성화 코드는 일회용이고, 이 화면을 닫으면 다시 볼 수 없어요.</p>
          </div>
          <div className="flex gap-2">
            <CopyButton value={all} label="아이디·코드 모두" />
            <Button onClick={b.reset}>다른 명렬 올리기</Button>
          </div>
        </div>
        <div className="mt-4 overflow-auto rounded-[12px] border border-line">
          <table className="w-full min-w-[520px] border-collapse text-[13px]">
            <thead>
              <tr className="bg-th text-xs font-semibold text-muted">
                <th scope="col" className="px-3 py-2 text-left">아이디</th>
                <th scope="col" className="px-3 py-2 text-left">활성화 코드 ({expiresText(r.accounts[0]?.expires_in ?? 0)} 안에 사용)</th>
                <th scope="col" className="px-3 py-2"><span className="sr-only">복사</span></th>
              </tr>
            </thead>
            <tbody>
              {r.accounts.map((a) => (
                <tr key={a.user_id} className="border-t border-line-soft">
                  <td className="px-3 py-2 font-mono text-xs text-ink">{a.login_id}</td>
                  <td className="px-3 py-2 font-mono text-xs text-ink-2 select-all break-all">{a.activation_code}</td>
                  <td className="px-3 py-2"><CopyButton value={a.activation_code} label={`${a.login_id} 코드`} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 rounded-[10px] bg-warn-soft px-3.5 py-3 text-xs leading-[18px] text-warn-ink">
          이 코드는 지금 한 번만 보여요. 안전한 방법으로 각자에게 전달해 주세요. 결과는 서버에서도 {new Date(r.result_expires_at).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "medium", timeStyle: "short" })}까지만 남아요.
        </p>
      </Card>
    );
  }

  if (b.step === "review" && b.preview) {
    const p = b.preview;
    const checkedAll = p.selectable_count > 0 && b.selected.length >= Math.min(p.selectable_count, STAFF_BATCH_MAX);
    return (
      <Card className="overflow-hidden">
        <CardHeader title="미리보기" aside={`${p.row_count}줄 · 발급 가능 ${p.selectable_count}줄`} />
        <p className="px-[18px] pb-3 text-xs text-muted">
          아직 계정은 만들어지지 않았어요. 발급할 줄을 고르고 아이디와 역할을 정한 뒤 발급해 주세요. 한 번에 최대 {STAFF_BATCH_MAX}명까지 발급할 수 있어요.
        </p>

        <div className="space-y-3 border-t border-line-soft bg-canvas px-[18px] py-3">
          <p className="text-[13px] font-semibold text-ink">고른 줄에 같은 역할 한꺼번에 지정</p>
          <RoleCheckList roles={roles} labels={labels} value={bulkRoles} onChange={setBulkRoles} compact />
          <Button size="sm" disabled={b.selected.length === 0 || bulkRoles.length === 0} onClick={() => b.applyRoles(bulkRoles)}>
            고른 {b.selected.length}줄에 적용
          </Button>
        </div>

        <div className="max-h-[520px] overflow-auto">
          <table className="w-full min-w-[980px] border-collapse text-[13px]">
            <thead className="sticky top-0 z-10">
              <tr className="bg-th text-xs font-semibold text-muted">
                <th scope="col" className="w-10 px-3 py-2.5">
                  <input type="checkbox" aria-label="발급할 수 있는 줄 모두 선택" className="size-4 accent-brand" checked={checkedAll} onChange={(e) => b.toggleAll(e.target.checked)} />
                </th>
                {["줄", "이름", "이메일", "연락처", "아이디", "역할", "담임 반"].map((h) => (
                  <th key={h} scope="col" className="whitespace-nowrap px-3 py-2.5 text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {p.rows.map((r) => {
                const v = b.rows[r.row_id];
                const problem = b.touched ? b.problem(r.row_id) : undefined;
                const names = v.role_ids.map(nameOf).filter((n): n is string => !!n);
                return (
                  <Fragment key={r.row_id}>
                    <tr className={`border-t border-line-soft ${!r.selectable ? "bg-canvas text-muted" : v.checked ? "" : "opacity-70"}`}>
                      <td className="px-3 py-2.5 text-center">
                        <input
                          type="checkbox"
                          aria-label={`${r.row_number}번째 줄 ${r.name} 발급`}
                          className="size-4 accent-brand"
                          disabled={!r.selectable}
                          checked={v.checked}
                          onChange={(e) => b.patch(r.row_id, { checked: e.target.checked })}
                        />
                      </td>
                      <td className="px-3 py-2.5 text-xs text-muted">{r.row_number}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-semibold text-ink">{r.name || "-"}</td>
                      <td className="px-3 py-2.5 text-xs">{r.email || "-"}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-xs">{r.phone || "-"}</td>
                      <td className="px-3 py-2.5">
                        <input
                          aria-label={`${r.row_number}번째 줄 아이디`}
                          value={v.login_id}
                          disabled={!r.selectable || !v.checked}
                          maxLength={64}
                          onChange={(e) => b.patch(r.row_id, { login_id: e.target.value })}
                          className="h-9 w-44 rounded-[9px] border border-line bg-surface px-2.5 font-mono text-xs text-ink focus-visible:outline-2 focus-visible:outline-brand disabled:bg-canvas"
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        {r.selectable ? (
                          <Button size="sm" disabled={!v.checked} aria-expanded={open === r.row_id} onClick={() => setOpen(open === r.row_id ? null : r.row_id)}>
                            {names.length > 0 ? names.join(", ") : "역할 고르기"}
                          </Button>
                        ) : (
                          <Badge tone="danger">발급 불가</Badge>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        {r.selectable ? (
                          <span className="inline-flex items-center gap-1.5 text-xs">
                            <input
                              type="checkbox"
                              aria-label={`${r.row_number}번째 줄 담임`}
                              className="size-4 accent-brand"
                              disabled={!v.checked}
                              checked={v.homeroom}
                              onChange={(e) => b.patch(r.row_id, { homeroom: e.target.checked })}
                            />
                            담임
                            {v.homeroom ? (
                              <>
                                <input aria-label={`${r.row_number}번째 줄 학년`} inputMode="numeric" maxLength={1} placeholder="학년" value={v.grade} onChange={(e) => b.patch(r.row_id, { grade: e.target.value })} className="h-8 w-12 rounded-[8px] border border-line bg-surface px-2 text-xs text-ink focus-visible:outline-2 focus-visible:outline-brand" />
                                <input aria-label={`${r.row_number}번째 줄 반`} inputMode="numeric" maxLength={2} placeholder="반" value={v.class_no} onChange={(e) => b.patch(r.row_id, { class_no: e.target.value })} className="h-8 w-12 rounded-[8px] border border-line bg-surface px-2 text-xs text-ink focus-visible:outline-2 focus-visible:outline-brand" />
                              </>
                            ) : null}
                          </span>
                        ) : null}
                      </td>
                    </tr>
                    {!r.selectable && r.errors.length > 0 ? (
                      <tr className="bg-danger-row">
                        <td />
                        <td colSpan={7} className="px-3 pb-2 text-xs text-danger">
                          {r.errors.map((e) => e.message).join(" · ")}
                        </td>
                      </tr>
                    ) : null}
                    {problem ? (
                      <tr>
                        <td />
                        <td colSpan={7} role="alert" className="px-3 pb-2 text-xs text-danger">{problem}</td>
                      </tr>
                    ) : null}
                    {open === r.row_id && r.selectable ? (
                      <tr className="bg-brand-row">
                        <td />
                        <td colSpan={7} className="px-3 pb-3">
                          <div className="max-w-[520px]">
                            <RoleCheckList roles={roles} labels={labels} value={v.role_ids} onChange={(ids) => b.patch(r.row_id, { role_ids: ids })} compact />
                          </div>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="space-y-3 border-t border-line-soft px-[18px] py-4">
          {b.tooMany ? <Notice tone="warn">한 번에 {STAFF_BATCH_MAX}명까지만 발급할 수 있어요. 일부를 해제해 주세요.</Notice> : null}
          {b.error ? <Notice tone="error" title={b.error.title}>{b.error.message}</Notice> : null}
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="primary" disabled={b.busy !== null || b.selected.length === 0 || b.tooMany} onClick={b.issue}>
              {b.busy === "issue" ? "발급하는 중…" : `${b.selected.length}명 발급`}
            </Button>
            <Button disabled={b.busy !== null} onClick={b.reset}>처음부터 다시</Button>
            {b.touched && b.invalid ? <span role="alert" className="text-xs text-danger">표시된 줄을 먼저 고쳐 주세요.</span> : null}
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-[18px]">
      <h2 className="text-base font-bold text-ink">명렬로 일괄 발급</h2>
      <p className="mt-0.5 text-xs text-muted">
        교직원 명렬(XLSX)을 올리면 목록을 뽑아 줘요. 각자의 역할은 다음 단계에서 정하고 한꺼번에 발급해요.
      </p>
      <form
        noValidate
        className="mt-4 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void b.runPreview();
        }}
      >
        <div className="flex flex-wrap items-center gap-3 rounded-[12px] bg-canvas px-3.5 py-3">
          <FileSpreadsheet aria-hidden className="size-4 shrink-0 text-brand" />
          <p className="min-w-0 flex-1 text-xs leading-[18px] text-ink-2">양식에 맞게 채운 파일이어야 해요. 먼저 양식을 받아 작성해 주세요.</p>
          <Button size="sm" onClick={downloadSample}>
            <Download aria-hidden className="mr-1 size-3.5" />양식 받기
          </Button>
        </div>
        {sampleError ? <Notice tone="error" title="양식을 받지 못했어요">{sampleError}</Notice> : null}
        <FileCard
          icon={FileSpreadsheet}
          title="교직원 명렬 (XLSX)"
          description="양식에 맞게 채운 한 시트짜리 파일 · 1 MiB 이하"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          file={b.file}
          error={b.fileError}
          disabled={b.busy !== null}
          onChange={b.choose}
        />
        {b.error ? <Notice tone="error" title={b.error.title}>{b.error.message}</Notice> : null}
        <div className="flex items-center gap-2">
          <Button type="submit" variant="primary" disabled={!b.file || !!b.fileError || b.busy !== null}>
            {b.busy === "preview" ? "읽는 중…" : "목록 뽑기"}
          </Button>
          <p className="ml-auto text-xs text-muted">이 단계에서는 계정이 만들어지지 않아요.</p>
        </div>
      </form>
    </Card>
  );
}
