"use client";

import { useState } from "react";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { usePlatformAdmins } from "@/hooks/usePlatformAdmins";
import { AccountTable } from "./AccountTable";
import { IssueForm } from "./IssueForm";
import { IssuedResult } from "./IssuedResult";

export function AdminAccountsView() {
  const s = usePlatformAdmins();
  const [schoolCode, setSchoolCode] = useState<string | null>(null);
  const loading = s.status === "loading";

  const notIssued = s.schools.filter((school) => school.issued === 0).length;

  async function issue() {
    if (!schoolCode) return;
    // 같은 학교를 실수로 두 번 발급하지 않도록, 발급에 성공하면 선택을 비운다.
    if (await s.issue(schoolCode)) setSchoolCode(null);
  }

  return (
    <>
      <Notice tone="dark">
        플랫폼 관리자는 학생 명단, 기록 원문, 사진을 볼 수 없어요. 여기서는 학교 관리자 계정만 발급해요.
      </Notice>
      <PageHeader title="학교 관리자 계정" description="학교를 고르면 학교 관리자 계정을 발급해요." />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="참여 학교" value={loading ? "-" : `${s.schools.length}개`} />
        <StatCard label="발급한 계정" value={loading ? "-" : `${s.accounts.length}개`} tone="brand" />
        <StatCard label="관리자 미발급" value={loading ? "-" : `${notIssued}개`} tone="danger" />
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
              schoolCode={schoolCode}
              issuing={s.issuing}
              error={s.issueError}
              onSelect={(code) => {
                setSchoolCode(code);
                s.clearIssueError();
              }}
              onIssue={issue}
            />
            {s.issued ? <IssuedResult issued={s.issued} onClose={s.dismissIssued} /> : null}
          </div>
          <AccountTable accounts={s.accounts} />
        </div>
      )}
    </>
  );
}
