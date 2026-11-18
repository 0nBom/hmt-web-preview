"use client";

import { ClipboardCheck, Check } from "lucide-react";
import { notFound, useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { statusOf } from "@/lib/support/meetings";
import { useSupportStore } from "@/lib/support/store";
import { studentById } from "@/lib/support/students";
import { MaterialDocument, type MaterialOptions } from "./MaterialDocument";
import { MaterialOptionsCard } from "./MaterialOptionsCard";
import { MeetingSettingsCard } from "./MeetingSettingsCard";
import { tierText } from "./StatusBadge";
import { useSupportPaths } from "./useSupportPaths";

/** 회의자료 자동 생성 화면: 왼쪽은 자료 본문, 오른쪽은 회의 설정과 자료에 넣을 내용 */
export function MeetingMaterialView({ studentId }: { studentId: string }) {
  const router = useRouter();
  const paths = useSupportPaths();
  const student = studentById(studentId);
  const meeting = useSupportStore((s) => s.meetings[studentId]);
  const { start, confirm } = useSupportStore.getState();
  const [options, setOptions] = useState<MaterialOptions>({ memo: false, role: true, photo: false });
  const [created, setCreated] = useState<string | null>(null);
  const [regenerated, setRegenerated] = useState(false);

  if (!student || !meeting) notFound();
  const status = statusOf(student, meeting);
  const tierLine = status.kind === "supporting" ? `${tierText(status)} (재회의)` : tierText(status);
  const noAttendees = meeting.attendees.length === 0;

  return (
    <>
      <div className="flex items-center gap-4 rounded-[14px] bg-brand-soft px-4 py-3 text-brand-dark print:hidden">
        <ClipboardCheck aria-hidden className="size-[22px] shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold leading-[21px]">회의자료를 자동으로 만들었어요</p>
          <p className="text-[13px] leading-[18px]">
            올해 관찰 기록과 강점, 이전 학년 지원 이력까지 모아 정리했어요. 회의 전에 내용을 고칠 수 있어요.
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button size="sm" variant="outlineBrand" onClick={() => window.print()}>
            PDF로 저장
          </Button>
          <Button size="sm" variant="outlineBrand" onClick={() => window.print()}>
            인쇄
          </Button>
          <Button
            size="sm"
            variant="outlineBrand"
            onClick={() => {
              const now = new Date();
              setCreated(`${now.getMonth() + 1}월 ${now.getDate()}일 ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`);
              setRegenerated(true);
            }}
          >
            다시 생성
          </Button>
        </div>
      </div>
      {regenerated ? (
        <p role="status" className="-mt-2 text-xs text-muted print:hidden">
          최신 기록으로 자료를 다시 만들었어요.
        </p>
      ) : null}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,725px)_minmax(0,333px)]">
        <MaterialDocument
          student={student}
          meeting={meeting}
          tierLine={tierLine}
          options={options}
          created={created ?? student.materialCreated}
        />
        <div className="flex flex-col gap-4 print:hidden">
          <MeetingSettingsCard student={student} meeting={meeting} />
          <MaterialOptionsCard value={options} onChange={setOptions} />
          <div className="flex flex-col gap-2">
            <Button
              variant="primary"
              className="h-[50px] w-full !rounded-[12px] text-[15px]"
              onClick={() => {
                start(studentId);
                router.push(paths.meeting(studentId));
              }}
            >
              {meeting.phase === "inProgress" ? "회의 이어서 진행" : "회의 시작"}
            </Button>
            <Button
              className="h-[46px] w-full !rounded-[12px]"
              disabled={meeting.confirmed || noAttendees}
              onClick={() => confirm(studentId)}
            >
              {meeting.confirmed ? (
                <>
                  <Check aria-hidden className="mr-1.5 size-4" />
                  참석자에게 알렸어요 · 일정 확정
                </>
              ) : (
                "참석자에게 회의 알림 보내기"
              )}
            </Button>
            {noAttendees ? <Notice tone="warn">참석자를 한 명 이상 골라야 알림을 보낼 수 있어요.</Notice> : null}
          </div>
        </div>
      </div>
    </>
  );
}
