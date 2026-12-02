"use client";

import { TriangleAlert } from "lucide-react";
import type { DescribedError } from "@/lib/api/errors";
import { longDate, type DetectedStudent } from "@/lib/support/derive";
import { useMeetingDraft } from "@/lib/support/draft";
import { useRouter } from "next/navigation";
import { useSupportPaths } from "./useSupportPaths";

/** 확인하지 않은 위기 알림이 있는 학생을 맨 위에 붉게 알린다. 확인 처리하거나 긴급 사례회의를 만들 수 있다. */
export function CrisisBanner({
  student,
  error,
  onAcknowledge,
}: {
  student: DetectedStudent;
  error: DescribedError | null;
  onAcknowledge: (alertId: string) => void;
}) {
  const router = useRouter();
  const paths = useSupportPaths();
  const setDraft = useMeetingDraft((s) => s.set);
  const alert = student.openAlerts[0];
  if (!alert) return null;
  return (
    <div role="alert" className="rounded-[14px] bg-danger px-4 py-3.5 text-white">
      <div className="flex items-center gap-3.5">
        <TriangleAlert aria-hidden className="size-6 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold leading-[21px]">
            위기 {alert.crisis_code} · {student.name}{alert.delivery_stage === "SECONDARY" ? " · 2차 전달" : ""}
          </p>
          <p className="truncate text-[13px] leading-[18px] text-danger-soft">
            {alert.content} · {longDate(alert.created_at)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onAcknowledge(alert.id)}
          className="h-10 shrink-0 rounded-[10px] border border-white/70 px-4 text-sm font-bold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          확인함
        </button>
        <button
          type="button"
          onClick={() => {
            setDraft(student.name, `위기 ${alert.crisis_code}: ${alert.content}`);
            router.push(paths.meetings);
          }}
          className="h-10 shrink-0 rounded-[10px] bg-white px-4 text-sm font-bold text-danger hover:bg-danger-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          긴급 사례회의
        </button>
      </div>
      {error ? (
        <p className="mt-2 text-[13px] text-danger-soft">
          {error.title} {error.message}
        </p>
      ) : null}
    </div>
  );
}
