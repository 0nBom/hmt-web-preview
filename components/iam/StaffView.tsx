"use client";

import { IssuedResult } from "@/components/platform/IssuedResult";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { useSchoolIam } from "@/hooks/useSchoolIam";
import { SchoolBadge } from "./SchoolBadge";
import { StaffIssueForm } from "./StaffIssueForm";
import { StaffTable } from "./StaffTable";

export function StaffView() {
  const s = useSchoolIam();
  const loading = s.status === "loading";
  const pending = s.staff.filter((a) => a.state === "PENDING").length;

  return (
    <>
      <PageHeader
        title="교직원 계정"
        description="교직원 계정을 직접 발급하고 관리해요. 역할을 지정해 권한을 줘요."
        aside={<SchoolBadge context={s.context} />}
      />
      <Notice>
        교직원은 승인을 기다리지 않고 학교 관리자가 발급한 계정으로 시작해요. 받는 권한은 지정한 역할의 권한을
        합친 거예요. 역할은 &lsquo;역할·권한&rsquo;에서 학교 단위로 관리해요.
      </Notice>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="교직원 계정" value={loading ? "-" : `${s.staff.length}개`} />
        <StatCard label="활성화 대기" value={loading ? "-" : `${pending}개`} tone="warn" />
        <StatCard label="역할" value={loading ? "-" : `${s.roles.length}개`} tone="brand" />
      </div>

      {s.status === "error" && s.loadError ? (
        <div className="space-y-3">
          <Notice tone="error" title={s.loadError.title}>{s.loadError.message}</Notice>
          <Button onClick={s.reload}>다시 시도</Button>
        </div>
      ) : null}

      {loading ? (
        <p role="status" className="py-16 text-center text-sm text-muted">
          교직원 계정을 불러오는 중이에요…
        </p>
      ) : null}

      {s.status === "ready" ? (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-5">
            <StaffIssueForm
              roles={s.roles}
              duties={s.duties}
              busy={s.busy}
              error={s.issued ? null : s.error}
              onIssue={s.issueStaff}
            />
            {s.issued ? (
              <IssuedResult
                issued={s.issued}
                subtitle={`${s.issued.name} · ${s.context?.school.name ?? ""}`}
                onClose={s.dismissIssued}
              />
            ) : null}
          </div>
          <StaffTable
            staff={s.staff}
            roles={s.roles}
            busy={s.busy}
            error={s.error}
            onSetRoles={s.setStaffRoles}
            onSuspend={s.suspend}
            onResume={s.resume}
            onReissue={s.reissueCode}
            filter={s.filter}
            truncated={s.truncated}
            onFilter={s.setFilter}
          />
        </div>
      ) : null}
    </>
  );
}
