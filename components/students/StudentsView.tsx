"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { PageFrame } from "@/components/layout/PageFrame";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { StatCard } from "@/components/ui/StatCard";
import { useStudents } from "@/hooks/useStudents";
import { STUDENT_LIST_LIMIT } from "@/lib/cloud/types";
import type { PhotoResult } from "./StudentPhoto";
import { SessionPanel } from "./SessionPanel";
import { StudentTable } from "./StudentTable";

export function StudentsView() {
  const s = useStudents();
  const ready = s.status === "ready";

  // 사진 확인 결과(id별). 같은 id라도 새로고침(version)마다 다시 확인하므로 version과 함께 저장한다.
  const [photoVersion, setPhotoVersion] = useState(0);
  const [photoResults, setPhotoResults] = useState<{ version: number; byId: Record<string, PhotoResult> }>({
    version: 0,
    byId: {},
  });
  const onPhoto = useCallback(
    (id: string, result: PhotoResult) =>
      setPhotoResults((prev) => ({
        version: photoVersion,
        byId: { ...(prev.version === photoVersion ? prev.byId : {}), [id]: result },
      })),
    [photoVersion],
  );
  const checked = photoResults.version === photoVersion ? photoResults.byId : {};
  const resolved = s.students.filter((st) => checked[st.id]).length;
  const withPhoto = s.students.filter((st) => checked[st.id] === "ok").length;
  const photoLabel =
    s.students.length === 0
      ? "-"
      : resolved < s.students.length
        ? `확인 중 ${resolved}/${s.students.length}`
        : `${withPhoto}/${s.students.length}명`;
  const refresh = () => {
    setPhotoVersion((v) => v + 1);
    s.reload();
  };

  return (
    <PageFrame
      title="우리 반 학생 명단"
      subtitle="담임 · 담당 학생"
      aside={
        ready ? (
          <div className="flex items-center gap-2">
            <Button size="sm" disabled={s.busy} onClick={refresh}>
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
            <StatCard label="사진이 있는 학생" value={photoLabel} tone="brand" />
            <StatCard label="한 번에 보이는 최대 인원" value={`${STUDENT_LIST_LIMIT}명`} tone="warn" />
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
            <StudentTable students={s.students} photoVersion={photoVersion} onPhoto={onPhoto} />
          )}
        </>
      ) : null}
    </PageFrame>
  );
}
