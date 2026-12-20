"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/Button";
import { ToastOnChange } from "@/components/ui/ToastOnChange";
import { getAccountDetail, getSchoolAdminDetail, updateAccountProfile } from "@/lib/api/endpoints";
import { describeError as describeApiError, type DescribedError } from "@/lib/api/errors";
import { queryKeys } from "@/lib/query/keys";
import { toast } from "@/lib/ui/toast";

const field = "h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-[13px] text-ink focus-visible:outline-2 focus-visible:outline-brand disabled:bg-canvas";
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString("ko-KR", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "-");

/**
 * 계정 연락처(이름·이메일·휴대전화)와 활성화 만료를 보여 준다.
 * 학교 관리자가 보는 교직원(`editable`)은 같은 학교의 일반 교직원 계정만 서버가 고치게 한다. 교육청이 보는 학교 관리자(`schoolId`)는 읽기만 한다.
 */
export function AccountContactCard({ userId, schoolId, editable = false }: { userId: string; schoolId?: string; editable?: boolean }) {
  const client = useQueryClient();
  const key = schoolId ? queryKeys.schoolAdminDetail(schoolId, userId) : queryKeys.accountDetail(userId);
  const query = useQuery({ queryKey: key, queryFn: ({ signal }) => (schoolId ? getSchoolAdminDetail(schoolId, userId, signal) : getAccountDetail(userId, signal)) });
  const [edit, setEdit] = useState<{ name: string; email: string; phone: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DescribedError | null>(null);

  if (query.isPending) return <p role="status" className="py-2 text-xs text-muted">연락처를 불러오는 중이에요…</p>;
  if (query.isError) {
    const e = describeApiError(query.error);
    return (
      <div className="space-y-1.5 py-2">
        <p role="alert" className="text-xs text-danger">{e.message}</p>
        <Button size="sm" onClick={() => void query.refetch()}>다시 시도</Button>
      </div>
    );
  }
  const a = query.data;
  const phoneOk = edit ? /^010\d{8}$/.test(edit.phone) : true;
  const emailOk = edit ? /^\S+@\S+\.\S+$/.test(edit.email) : true;
  const valid = edit ? edit.name.trim() !== "" && phoneOk && emailOk : false;

  const save = async () => {
    if (!edit || !valid || busy) return;
    setBusy(true);
    setError(null);
    try {
      const next = await updateAccountProfile(userId, { name: edit.name.trim(), email: edit.email.trim(), phone: edit.phone });
      client.setQueryData(key, next);
      // 목록의 이름도 달라질 수 있다.
      void client.invalidateQueries({ queryKey: queryKeys.staffAll });
      setEdit(null);
      toast.success("교직원 정보를 수정했어요", "로그인 아이디는 그대로예요.");
    } catch (e) {
      setError(describeApiError(e, { IDENTITY_ALREADY_ASSIGNED: { title: "이미 등록된 교직원이에요", message: "같은 이름과 전화번호의 계정이 이미 있어요. 입력을 확인해 주세요." } }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2 pt-3">
      {edit ? (
        <form noValidate onSubmit={(e) => { e.preventDefault(); void save(); }} className="grid max-w-xl gap-2 sm:grid-cols-3">
          <label className="text-xs text-muted">이름<input aria-label="이름" value={edit.name} maxLength={40} disabled={busy} onChange={(e) => setEdit({ ...edit, name: e.target.value })} className={field} /></label>
          <label className="text-xs text-muted">이메일<input aria-label="이메일" type="email" value={edit.email} disabled={busy} onChange={(e) => setEdit({ ...edit, email: e.target.value })} className={field} /></label>
          <label className="text-xs text-muted">휴대전화(숫자 11자리)<input aria-label="휴대전화" inputMode="numeric" maxLength={11} value={edit.phone} disabled={busy} onChange={(e) => setEdit({ ...edit, phone: e.target.value.replace(/\D/g, "") })} className={field} /></label>
          {!phoneOk || !emailOk ? <p role="alert" className="text-xs text-danger sm:col-span-3">{!emailOk ? "이메일 형식을 확인해 주세요. " : ""}{!phoneOk ? "휴대전화는 010으로 시작하는 숫자 11자리예요." : ""}</p> : null}
          <ToastOnChange tone="error" value={error} />
          <div className="flex gap-2 sm:col-span-3">
            <Button type="submit" size="sm" variant="primary" disabled={busy || !valid}>{busy ? "저장하는 중…" : "저장"}</Button>
            <Button type="button" size="sm" disabled={busy} onClick={() => setEdit(null)}>취소</Button>
          </div>
        </form>
      ) : (
        <>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13px]">
            <dt className="text-muted">이름</dt><dd className="font-semibold text-ink">{a.name ?? "미등록"}</dd>
            <dt className="text-muted">이메일</dt><dd className="font-semibold text-ink">{a.email ?? "미등록"}</dd>
            <dt className="text-muted">휴대전화</dt><dd className="font-semibold text-ink">{a.phone ?? "미등록"}</dd>
            {a.state === "PENDING" ? <><dt className="text-muted">활성화 만료</dt><dd className="font-semibold text-ink">{when(a.activation_expires_at)}</dd></> : null}
          </dl>
          {editable ? <Button size="sm" onClick={() => setEdit({ name: a.name ?? "", email: a.email ?? "", phone: a.phone ?? "" })}>정보 수정</Button> : null}
        </>
      )}
    </div>
  );
}
