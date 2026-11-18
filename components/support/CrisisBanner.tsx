"use client";

import { TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import type { DetectedStudent } from "@/lib/support/types";
import { useSupportPaths } from "./useSupportPaths";

/** 위기 알림이 올라온 학생을 맨 위에 붉게 알린다. 긴급 사례회의 버튼은 회의자료로 이동한다. */
export function CrisisBanner({ student }: { student: DetectedStudent }) {
  const router = useRouter();
  const paths = useSupportPaths();
  if (!student.crisis) return null;
  return (
    <div role="alert" className="flex items-center gap-3.5 rounded-[14px] bg-danger px-4 py-3.5 text-white">
      <TriangleAlert aria-hidden className="size-6 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-bold leading-[21px]">
          위기 {student.crisis.code} {student.crisis.title} · {student.grade}학년 {student.classNo}반 {student.name}
        </p>
        <p className="text-[13px] leading-[18px] text-danger-soft">{student.crisis.flow}</p>
      </div>
      <button
        type="button"
        onClick={() => router.push(paths.material(student.id))}
        className="h-10 shrink-0 rounded-[10px] bg-white px-4 text-sm font-bold text-danger hover:bg-danger-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        긴급 사례회의
      </button>
    </div>
  );
}
