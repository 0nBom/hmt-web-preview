"use client";

import Link from "next/link";
import { ToastOnChange } from "@/components/ui/ToastOnChange";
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
  const loading = s.schoolsQuery.isPending;
  const pending = s.accounts.filter((a) => a.state === "PENDING").length;

  return (
    <>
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
              onSuspend={s.suspend}
              onResume={s.resume}
              onDelete={s.remove}
              onReissue={(a) => s.reissueCode(a.user_id, a.login_id, a.name ?? "")}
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
