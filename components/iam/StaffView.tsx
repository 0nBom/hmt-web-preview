"use client";

import { useMemo, useState } from "react";
import { IssuedResult } from "@/components/platform/IssuedResult";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { useSchoolIam } from "@/hooks/useSchoolIam";
import { SchoolBadge } from "./SchoolBadge";
import { StaffBulkIssue } from "./StaffBulkIssue";
import { StaffIssueForm } from "./StaffIssueForm";
import { StaffTable } from "./StaffTable";

type Mode = "single" | "bulk";
const MODES: { id: Mode; label: string; help: string }[] = [
  { id: "single", label: "한 명 발급", help: "이름·연락처·이메일과 역할을 직접 입력해요." },
  { id: "bulk", label: "명렬로 일괄 발급", help: "교직원 명렬(XLSX)에서 목록을 뽑아, 역할을 정하고 한꺼번에 만들어요." },
];

export function StaffView() {
  const s = useSchoolIam();
  const [mode, setMode] = useState<Mode>("single");
  const loading = s.status === "loading";
  const pending = s.staff.filter((a) => a.state === "PENDING").length;
  const labels = useMemo(() => Object.fromEntries(s.permissions.map((p) => [p.permission, p.label])), [s.permissions]);

  return (
    <>
      <PageHeader
        title="교직원 계정"
        description="교직원 계정을 발급하고 관리해요. 교직원 명단을 미리 올리지 않아도 돼요."
        aside={<SchoolBadge context={s.context} />}
      />
      <Notice>
        계정은 두 가지 방법으로 만들어요. 한 명씩 직접 입력하거나, 교직원 명렬(XLSX)에서 목록을 뽑아 각자의 역할을 정하고
        한꺼번에 발급해요. 받는 권한은 지정한 역할의 권한이고, 역할은 &lsquo;역할·권한&rsquo;에서 학교 단위로 관리해요.
      </Notice>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="교직원 계정" value={loading ? "-" : `${s.staff.length}개`} />
        <StatCard label="활성화 대기" value={loading ? "-" : `${pending}개`} tone="warn" />
        <StatCard label="사용 중인 역할" value={loading ? "-" : `${s.roles.length}개`} tone="brand" />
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
        <>
          <div role="tablist" aria-label="발급 방법" className="flex flex-wrap gap-2">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={mode === m.id}
                onClick={() => {
                  // 이전 발급 결과(활성화 코드)가 다른 방법 화면에 남지 않게 닫는다.
                  s.dismissIssued();
                  setMode(m.id);
                }}
                className={`rounded-[10px] border px-4 py-2.5 text-left text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                  mode === m.id ? "border-brand bg-brand-row text-brand-dark" : "border-line bg-surface text-ink-2 hover:bg-canvas"
                }`}
              >
                {m.label}
                <span className="block text-xs font-normal text-muted">{m.help}</span>
              </button>
            ))}
          </div>

          {/* 요청이 진행 중일 때 모드를 바꿔도 결과(활성화 코드)를 잃지 않도록 계속 마운트해 두고 숨기기만 한다. */}
          <div hidden={mode !== "bulk"}>
            <StaffBulkIssue roles={s.roles} labels={labels} onIssued={s.refresh} />
          </div>

          <div className={`grid items-start gap-5 ${mode === "single" ? "xl:grid-cols-[minmax(0,400px)_minmax(0,1fr)]" : ""}`}>
            {mode === "single" ? (
              <div className="flex min-w-0 flex-col gap-5">
                <StaffIssueForm
                  roles={s.roles}
                  labels={labels}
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
            ) : s.issued ? (
              <IssuedResult
                issued={s.issued}
                subtitle={`${s.issued.name} · ${s.context?.school.name ?? ""}`}
                onClose={s.dismissIssued}
              />
            ) : null}
            {s.deviceReset ? (
              <Notice tone="success" title="기기를 해제했어요">
                {`${s.deviceReset.name || s.deviceReset.login_id} 선생님의 로그인이 풀렸어요. 새 휴대폰에서 앱을 열어 기기를 다시 등록하도록 안내해 주세요. 등록 코드가 필요하면 '코드 재발급'을 쓰세요.`}
                <button type="button" onClick={s.dismissDeviceReset} className="ml-2 font-semibold underline">닫기</button>
              </Notice>
            ) : null}
            <StaffTable
              staff={s.staff}
              roles={s.roles}
              allRoles={s.allRoles}
              labels={labels}
              permissions={s.permissions}
              busy={s.busy}
              error={s.error}
              onLoadAccess={s.loadAccess}
              onSaveAccess={s.saveAccess}
              onSuspend={s.suspend}
              onResume={s.resume}
              onReissue={s.reissueCode}
              onResetDevice={s.resetDevice}
              filter={s.filter}
              truncated={s.truncated}
              onFilter={s.setFilter}
            />
          </div>
        </>
      ) : null}
    </>
  );
}
