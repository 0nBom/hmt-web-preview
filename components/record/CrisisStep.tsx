import { ChevronLeft } from "lucide-react";
import { Notice } from "@/components/ui/Notice";
import type { DescribedError } from "@/lib/api/errors";
import type { CrisisCode, StudentSummary } from "@/lib/api/types";
import { CRISIS_TYPES, DEFAULT_RECIPIENTS } from "@/lib/support/crisis";
import { isPlaced, placeLabel } from "@/lib/record/grades";

/** 위기 신호: 빨간 띠 + C01~C07 라디오 카드 + 알림 대상 + "지금 알리기". */
export function CrisisStep({ student, code, onCode, onBack, onSend, busy, error }: { student: StudentSummary; code: CrisisCode | null; onCode: (c: CrisisCode) => void; onBack: () => void; onSend: () => void; busy: boolean; error: DescribedError | null }) {
  return (
    <div className="flex flex-1 flex-col">
      <div className="bg-app-crisis px-3 py-3 text-white">
        <div className="flex items-center gap-2">
          <button type="button" aria-label="이전으로" disabled={busy} onClick={onBack} className="-ml-1 rounded-md p-1"><ChevronLeft aria-hidden className="size-5" /></button>
          <h1 className="text-base font-bold">위기 신호</h1>
          <span className="ml-auto rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">{student.display_name}{isPlaced(student) ? ` · ${placeLabel(student)}` : ""}</span>
        </div>
        <p className="mt-2 text-[13px] leading-5 opacity-95">학생이 위험할 수 있다고 느꼈다면, 담당자에게 바로 알려요. 기록은 따로 남지 않아도 괜찮아요.</p>
      </div>
      <div className="flex-1 space-y-2 px-3 pb-24 pt-3" role="radiogroup" aria-label="위기 유형">
        {CRISIS_TYPES.map((c) => {
          const on = code === c.code;
          return (
            <button key={c.code} type="button" role="radio" aria-checked={on} onClick={() => onCode(c.code)} className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left ${on ? "border-2 border-app-crisis-line bg-app-crisis-soft px-[13px]" : "border border-app-line bg-surface"}`}>
              <span aria-hidden className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${on ? "border-app-crisis-line" : "border-app-line"}`}>{on ? <span className="size-2.5 rounded-full bg-app-crisis-line" /> : null}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-app-ink">{c.label} <span className="text-[10.5px] font-normal text-app-ink-3">{c.code}</span></span>
                <span className="block text-xs text-app-ink-3">{c.hint}</span>
              </span>
              <span className="shrink-0 text-right text-[11px] leading-4 text-app-ink-3">{DEFAULT_RECIPIENTS[c.code].join(" ·\n")}</span>
            </button>
          );
        })}
        {error ? <Notice tone="error" title={error.title}>{error.message}</Notice> : null}
      </div>
      <div className="sticky bottom-0 space-y-2 border-t border-app-line bg-surface px-3 py-2.5">
        <p className="text-xs text-app-ink-2">{code ? `알림 대상: ${DEFAULT_RECIPIENTS[code].join(" · ")}` : "알릴 항목을 골라주세요"}</p>
        <button type="button" disabled={!code || busy} onClick={onSend} className="h-12 w-full rounded-xl bg-app-crisis text-[15px] font-bold text-white disabled:bg-app-line disabled:text-app-ink-3">{busy ? "보내는 중…" : "지금 알리기"}</button>
      </div>
    </div>
  );
}
