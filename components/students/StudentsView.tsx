"use client";

import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { PageFrame } from "@/components/layout/PageFrame";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { StatCard } from "@/components/ui/StatCard";
import { useStudents } from "@/hooks/useStudents";
import { STUDENT_LIST_LIMIT } from "@/lib/cloud/types";
import { SessionPanel } from "./SessionPanel";
import { StudentTable } from "./StudentTable";

export function StudentsView() {
  const s = useStudents();
  const ready = s.status === "ready";

  return (
    <PageFrame
      title="우리 반 학생 명단"
      subtitle="담임 · 담당 학생"
      aside={
        ready ? (
          <div className="flex items-center gap-2">
            <Button size="sm" disabled={s.busy} onClick={s.reload}>
              <RefreshCw aria-hidden className="mr-1.5 size-3.5" />
              새로고침
            </Button>
            <Button size="sm" disabled={s.busy} onClick={s.logout}>
              로그아웃
            </Button>
          </div>
        ) : null
      }
    >
      {s.status === "loading" ? (
        <p role="status" className="py-16 text-center text-sm text-muted">
          담당 학생을 불러오는 중이에요…
        </p>
      ) : null}

      {s.status === "unauthenticated" ? (
        <SessionPanel busy={s.busy} error={s.error} onStart={s.startSession} />
      ) : null}

      {s.status === "error" && s.error ? (
        <div className="space-y-3">
          <Notice tone="error" title={s.error.title}>{s.error.message}</Notice>
          <Button onClick={s.reload}>다시 시도</Button>
        </div>
      ) : null}

      {ready ? (
        <>
          <Notice>
            담당 학생의 이름과 참조 번호만 보여요. 지원 기록 원문은 이 목록에서 열리지 않고, 열람은 모두 기록돼요. (제한 열람)
          </Notice>
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard label="담당 학생" value={`${s.students.length}명`} />
            <StatCard label="한 번에 보이는 최대 인원" value={`${STUDENT_LIST_LIMIT}명`} tone="warn" />
            <StatCard label="조회 상태" value="최신" tone="brand" />
          </div>
          {s.students.length === 0 ? (
            <div className="rounded-2xl border border-line bg-surface px-6 py-12 text-center">
              <p className="text-sm font-semibold text-ink">담당 학생이 없어요</p>
              <p className="mt-1 text-[13px] text-muted">
                이 세션의 범위에 등록된 명렬이 없어요.{" "}
                <Link href="/roster" className="font-semibold text-brand underline">
                  명렬표 등록
                </Link>
                에서 먼저 등록해 주세요.
              </p>
            </div>
          ) : (
            <StudentTable students={s.students} />
          )}
        </>
      ) : null}
    </PageFrame>
  );
}
