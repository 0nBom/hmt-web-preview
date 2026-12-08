import { AlertTriangle, ChevronLeft } from "lucide-react";
import { StudentPhoto } from "@/components/students/StudentPhoto";
import { gradeColor, isPlaced, placeLabel, type GradeColorMap } from "@/lib/record/grades";
import type { StudentSummary } from "@/lib/api/types";

/** 기록 폼 맨 위: 뒤로 · 사진 · 이름 · 체육복 색 점 + 학년반번호 · 위기 신호 버튼 */
export function StudentHeader({ student, colors, onBack, onCrisis, disabled }: { student: StudentSummary; colors: GradeColorMap; onBack: () => void; onCrisis: () => void; disabled?: boolean }) {
  const color = gradeColor(student.grade, colors);
  return (
    <div className="flex items-center gap-2.5 border-b border-app-line bg-surface px-3 py-2.5">
      <button type="button" aria-label="이전으로" disabled={disabled} onClick={onBack} className="-ml-1 rounded-md p-1 text-app-ink-2 disabled:opacity-50">
        <ChevronLeft aria-hidden className="size-5" />
      </button>
      <StudentPhoto studentId={student.id} photoId={student.photo_id} name={student.display_name} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-bold text-app-ink">{student.display_name}</p>
        {isPlaced(student) ? (
          <p className="flex items-center gap-1.5 text-xs text-app-ink-3">
            <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: color.bg }} />
            {placeLabel(student)}
          </p>
        ) : null}
      </div>
      <button type="button" disabled={disabled} onClick={onCrisis} className="flex h-9 shrink-0 items-center gap-1 rounded-full border border-app-crisis-line px-3 text-[13px] font-semibold text-app-crisis disabled:opacity-50">
        <AlertTriangle aria-hidden className="size-3.5" />
        위기 신호
      </button>
    </div>
  );
}
