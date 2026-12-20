"use client";

import Link from "next/link";
import { ToastOnChange } from "@/components/ui/ToastOnChange";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { usePlatformAdmins } from "@/hooks/usePlatformAdmins";
import { AccountTable } from "./AccountTable";
import { IssueForm } from "./IssueForm";
import { IssuedResult } from "./IssuedResult";

export function AdminAccountsView() {
  const s = usePlatformAdmins();
  const { confirm, dialog } = useConfirm();
  const firstAdmin = s.accounts.find((a) => a.admin_origin === "EDUCATION_OFFICE" && a.state !== "SUSPENDED") ?? null;
  // 삭제는 되돌릴 수 없어서 먼저 확인한다. 활성화 대기 계정은 코드가 폐기되고 같은 아이디로 새로 발급할 수 있다.
  const askResetPassword = async (a: { user_id: string; login_id: string; name: string | null }) => {
    const ok = await confirm({
      title: `${a.name ?? a.login_id}의 비밀번호를 초기화할까요?`,
      message: "임시 비밀번호가 발급되고 이전 비밀번호와 로그인 세션이 바로 무효가 돼요. 패스키와 앱 기기는 유지돼요. 임시 비밀번호는 30분 안에 한 번만 쓸 수 있고, 이 화면에서 한 번만 보여요.",
      confirmLabel: "초기화",
      tone: "danger",
    });
    if (ok) await s.resetPassword(a);
  };
  const askDelete = async (userId: string) => {
    const a = s.accounts.find((x) => x.user_id === userId);
    const ok = await confirm({
      title: `${a?.name ?? a?.login_id ?? "이 계정"}을 삭제할까요?`,
      message: a?.state === "PENDING" ? "활성화 대기 중인 계정이에요. 삭제하면 발급한 활성화 코드를 쓸 수 없어요." : "정지된 계정을 삭제해요. 삭제한 계정은 되돌릴 수 없어요.",
      confirmLabel: "삭제",
      tone: "danger",
    });
    return ok ? s.remove(userId) : ("error" as const);
  };
  const loading = s.schoolsQuery.isPending;
  const pending = s.accounts.filter((a) => a.state === "PENDING").length;

  return (
    <>
      {dialog}
      <Notice tone="dark">
        교육청 담당은 학생 명단, 기록 원문, 사진을 볼 수 없어요. 여기서는 관할 학교의 학교 관리자 계정만 발급·관리해요.
      </Notice>
      <PageHeader title="학교 관리자 계정" description="관할 학교를 고르면 학교 관리자 계정을 발급하고 관리해요." />
      {s.schoolsQuery.isSuccess && s.schools.length === 0 ? (
        <Notice tone="info" title="관할 학교가 아직 없어요">
          학교 관리자 계정은 관할 학교가 있어야 발급할 수 있어요. <Link href="/platform/schools" className="font-semibold underline">학교 추가</Link>에서 학교를 먼저 등록해 주세요.
        </Notice>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="관할 학교" value={loading ? "-" : `${s.schools.length}개`} />
        <StatCard label="선택한 학교의 계정" value={s.schoolId ? `${s.accounts.length}개` : "-"} tone="brand" />
        <StatCard label="활성화 대기" value={s.schoolId ? `${pending}개` : "-"} tone="warn" />
      </div>

      {s.loadError ? (
        <div className="space-y-3">
          <Notice tone="error" title={s.loadError.title}>{s.loadError.message}</Notice>
          <Button onClick={() => void s.schoolsQuery.refetch()}>다시 시도</Button>
        </div>
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-5">
            <IssueForm
              schools={s.schools}
              loading={loading}
              schoolId={s.schoolId}
              busy={s.busy}
              error={s.issued || s.needsReauth ? null : s.error}
              onSelect={s.selectSchool}
              onIssue={s.issue}
            />
            {firstAdmin ? (
              <Notice tone="info" title="최초 관리자가 이미 발급돼 있어요">
                이 학교는 교육청이 발급한 관리자({firstAdmin.name ?? firstAdmin.login_id})가 있어요{firstAdmin.state === "PENDING" ? ". 아직 활성화 전이라면 새로 발급하지 말고 오른쪽 표에서 코드를 재발급하세요" : ". 같은 학교에 다시 최초 발급을 하면 서버가 거절해요"}. 이후 관리자는 학교 관리자가 위임해 추가해요.
              </Notice>
            ) : null}
            {s.issued ? (
              <IssuedResult
                issued={s.issued}
                subtitle={`${s.issued.name} · ${s.issued.school}`}
                onClose={s.dismissIssued}
              />
            ) : null}
          </div>
          <div className="flex min-w-0 flex-col gap-3">
            {s.needsReauth ? (
              <Notice tone="warn" title="패스키로 다시 확인해 주세요">
                <span className="block">중요한 작업이라 방금 전에 본인 확인을 한 번 더 해야 해요. 확인하면 멈춘 작업을 이어서 해요.</span>
                <Button size="sm" className="mt-2" disabled={s.busy} onClick={() => void s.confirmReauth()}>
                  패스키로 확인하고 이어서 하기
                </Button>
              </Notice>
            ) : null}
            {s.schoolId && s.issued ? <ToastOnChange tone="error" value={s.error} /> : null}
            <AccountTable
              accounts={s.accounts}
              loading={s.accountsLoading}
              busy={s.busy}
              schoolSelected={s.schoolId !== null}
              schoolId={s.schoolId}
              onSuspend={s.suspend}
              onResume={s.resume}
              onDelete={askDelete}
              onReissue={(a) => s.reissueCode(a.user_id, a.login_id, a.name ?? "")}
              onResetPassword={askResetPassword}
              filter={s.filter}
              truncated={s.truncated}
              onFilter={s.setFilter}
            />
          </div>
        </div>
      )}
    </>
  );
}
