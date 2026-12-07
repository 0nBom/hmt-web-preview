import { Bell, Check } from "lucide-react";
import { Notice } from "@/components/ui/Notice";
import type { CrisisCreated, ObservationResult, StudentSummary } from "@/lib/api/types";

const primary = "h-12 w-full rounded-xl bg-app-primary text-[15px] font-bold text-white";
const secondary = "h-12 w-full rounded-xl border border-app-line bg-surface text-[15px] font-bold text-app-ink-2";

/** 저장 완료(앱의 홈 "저장했어요" 배너에 해당). */
export function SavedStep({ student, result, onAgain, onOther }: { student: StudentSummary; result: ObservationResult; onAgain: () => void; onOther: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-app-primary-soft text-app-primary"><Check aria-hidden className="size-7" /></span>
      <h1 className="text-xl font-bold text-app-ink">저장했어요</h1>
      <p className="text-[13px] text-app-ink-2">{student.display_name} · 어려움 {result.item_codes.length}개 · 강점 {result.strength_codes.length}개</p>
      <p className="text-xs text-app-ink-3">기록은 지원팀만 봐요</p>
      <div className="mt-4 flex w-full flex-col gap-2">
        <button type="button" className={primary} onClick={onAgain}>같은 학생 한 번 더</button>
        <button type="button" className={secondary} onClick={onOther}>다른 학생 기록</button>
      </div>
    </div>
  );
}

/** 위기 알림을 보낸 뒤 안내. */
export function CrisisSent({ student, result, onDone }: { student: StudentSummary; result: CrisisCreated; onDone: () => void }) {
  const none = result.routing_warning === "NO_RECIPIENTS" || result.recipient_count === 0;
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-16 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-app-crisis-soft text-app-crisis"><Bell aria-hidden className="size-7" /></span>
      <h1 className="text-xl font-bold text-app-ink">{none ? "위기 신호를 접수했어요" : "담당자에게 알렸어요"}</h1>
      {none ? (
        <Notice tone="error" title="알림을 받을 담당자가 없어요">이 위기 유형에 지정된 담당 직무가 없어서 아무에게도 알림이 가지 않았어요. 학교 관리자나 담당 교직원에게 직접 알려 주세요.</Notice>
      ) : (
        <p className="text-[13px] leading-5 text-app-ink-2">{student.display_name} 학생 · 알림 대상 {result.recipient_count ?? 0}명. 담당자가 확인했는지는 이 화면에서 알 수 없어요. 학생 곁에서 안전을 먼저 확인해 주세요.</p>
      )}
      <button type="button" className={`${secondary} mt-4`} onClick={onDone}>기록으로 돌아가기</button>
    </div>
  );
}
