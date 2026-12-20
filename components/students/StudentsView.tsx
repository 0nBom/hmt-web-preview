"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { PageFrame } from "@/components/layout/PageFrame";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { StatCard } from "@/components/ui/StatCard";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { useStudents } from "@/hooks/useStudents";
import { loadAccess } from "@/lib/api/access";
import { deleteStudent, deleteStudentPhoto } from "@/lib/api/endpoints";
import { describeError, type DescribedError } from "@/lib/api/errors";
import { STUDENT_LIST_LIMIT, type StudentRecordScope } from "@/lib/api/types";
import { StudentTable } from "./StudentTable";
import { ToastOnChange } from "@/components/ui/ToastOnChange";
import { LoadingBlock } from "@/components/ui/Skeleton";

export function StudentsView() {
  const s = useStudents();
  const client = useQueryClient();
  const ready = s.isSuccess;
  const loadError = s.isError ? describeError(s.error) : null;
  const { confirm, dialog } = useConfirm();
  const [admin, setAdmin] = useState(false);
  const [scope, setScope] = useState<StudentRecordScope | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState<DescribedError | null>(null);
  // 학생 삭제는 학교 관리자만 한다. 권한을 확인하기 전에는 버튼을 숨긴다.
  useEffect(() => {
    let alive = true;
    loadAccess().then((a) => {
      if (!alive) return;
      setAdmin(a.schoolAdmin);
      setScope(a.recordScope);
    });
    return () => {
      alive = false;
    };
  }, []);

  async function remove(student: { id: string; display_name: string }) {
    if (busyId) return;
    const ok = await confirm({
      title: `${student.display_name} 학생을 삭제할까요?`,
      message: "기록 열람·관찰 입력용 명단에서 빠져요. 학적과 관찰·회의 기록은 그대로 남아요.",
      confirmLabel: "삭제",
      tone: "danger",
    });
    if (!ok) return;
    setBusyId(student.id);
    setRemoveError(null);
    try {
      await deleteStudent(student.id);
      // 다른 범위(기록 입력용 등)의 학생 목록 캐시도 함께 낡은 값이 된다.
      await client.invalidateQueries({ queryKey: queryKeys.students.all });
    } catch (e) {
      setRemoveError(describeError(e));
    } finally {
      setBusyId(null);
    }
  }

  async function removePhoto(student: { id: string; display_name: string }) {
    if (busyId) return;
    const ok = await confirm({
      title: `${student.display_name} 학생의 사진만 삭제할까요?`,
      message: "등록된 사진만 지워져요. 학생과 관찰·회의 기록은 그대로 남고, 사진은 다시 올려 등록할 수 있어요.",
      confirmLabel: "사진 삭제",
      tone: "danger",
    });
    if (!ok) return;
    setBusyId(student.id);
    setRemoveError(null);
    try {
      await deleteStudentPhoto(student.id);
      await client.invalidateQueries({ queryKey: queryKeys.students.all });
    } catch (e) {
      setRemoveError(describeError(e));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <PageFrame
      title="학생 명단"
      subtitle={scope === "SCHOOL" ? "학교 전체 학생" : scope === "HOMEROOM" ? "담당 학년·반 학생" : "열람할 수 있는 학생"}
      aside={
        ready ? (
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={() => void s.refetch()}>
              <RefreshCw aria-hidden className="mr-1.5 size-3.5" />
              새로고침
            </Button>
          </div>
        ) : null
      }
    >
      {s.isPending ? (
        <LoadingBlock label="담당 학생을 불러오는 중이에요" variant="table" />
      ) : null}

      {loadError?.needsSession ? (
        <p role="status" className="py-16 text-center text-sm text-muted">로그인 화면으로 이동하는 중이에요…</p>
      ) : null}

      {loadError && !loadError.needsSession ? (
        <div className="space-y-3">
          <Notice tone="error" title={loadError.title}>{loadError.message}</Notice>
          <Button onClick={() => void s.refetch()}>다시 시도</Button>
        </div>
      ) : null}

      {dialog}
      <ToastOnChange tone="error" value={removeError} />
      {ready ? (
        <>
          <Notice>
            담당 학생의 이름과 참조 번호만 보여요. 지원 기록 원문은 이 목록에서 열리지 않고, 열람은 모두 기록돼요. (제한 열람)
          </Notice>
          <div className="grid gap-3 sm:grid-cols-2">
            <StatCard label="열람할 수 있는 학생" value={`${s.data.length}명`} />
            <StatCard label="한 번에 보이는 최대 인원" value={`${STUDENT_LIST_LIMIT}명`} tone="warn" />
          </div>
          {s.data.length === 0 ? (
            <div className="rounded-2xl border border-line bg-surface px-6 py-12 text-center">
              <p className="text-sm font-semibold text-ink">담당 학생이 없어요</p>
              <p className="mt-1 text-[13px] text-muted">
                이 세션의 범위에 배정된 학생이 없어요. 학교 관리자가{" "}
                <Link href="/school/student-roster" className="font-semibold text-brand underline">
                  학생 명단
                </Link>
                을 등록했는지 확인해 주세요.
              </p>
            </div>
          ) : (
            <StudentTable students={s.data} onDelete={admin ? remove : undefined} onDeletePhoto={admin ? removePhoto : undefined} busyId={busyId} />
          )}
        </>
      ) : null}
    </PageFrame>
  );
}
