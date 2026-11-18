"use client";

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
  const loading = s.status === "loading";
  const pending = s.accounts.filter((a) => a.state === "PENDING").length;

  return (
    <>
      <Notice tone="dark">
        교육청 담당은 학생 명단, 기록 원문, 사진을 볼 수 없어요. 여기서는 관할 학교의 학교 관리자 계정만 발급·관리해요.
      </Notice>
      <PageHeader title="학교 관리자 계정" description="관할 학교를 고르면 학교 관리자 계정을 발급하고 관리해요." />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="관할 학교" value={loading ? "-" : `${s.schools.length}개`} />
        <StatCard label="선택한 학교의 계정" value={s.schoolId ? `${s.accounts.length}개` : "-"} tone="brand" />
        <StatCard label="활성화 대기" value={s.schoolId ? `${pending}개` : "-"} tone="warn" />
      </div>

      {s.status === "error" && s.loadError ? (
        <div className="space-y-3">
          <Notice tone="error" title={s.loadError.title}>{s.loadError.message}</Notice>
          <Button onClick={s.reload}>다시 시도</Button>
        </div>
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-5">
            <IssueForm
              schools={s.schools}
              loading={loading}
              schoolId={s.schoolId}
              busy={s.busy}
              error={s.issued ? null : s.error}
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
            {s.schoolId && s.issued && s.error ? (
              <Notice tone="error" title={s.error.title}>{s.error.message}</Notice>
            ) : null}
            <AccountTable
              accounts={s.accounts}
              loading={s.accountsLoading}
              busy={s.busy}
              schoolSelected={s.schoolId !== null}
              onSuspend={s.suspend}
              onResume={s.resume}
              onReissue={(a) => s.reissueCode(a.user_id, a.login_id, a.name ?? "")}
            />
          </div>
        </div>
      )}
    </>
  );
}
