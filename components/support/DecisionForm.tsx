"use client";

import { Plus, X } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { TIER_LABEL } from "@/lib/support/meetings";
import type { Decision, PlanRow, Tier } from "@/lib/support/types";

const inputClass =
  "h-[42px] w-full rounded-[10px] border border-line bg-surface px-3 text-sm text-ink placeholder:text-placeholder focus-visible:outline-2 focus-visible:outline-brand";
const cellInput =
  "h-9 w-full bg-transparent px-3 text-sm text-ink placeholder:text-placeholder focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand";

const TIER_ON: Record<Tier, string> = {
  1: "border-2 border-brand bg-brand-soft text-brand-dark",
  2: "border-2 border-warn bg-warn-soft text-warn-ink",
  3: "border-2 border-danger bg-danger-soft text-danger",
};
const OFF = "border border-line bg-surface text-ink hover:bg-canvas";
const choice =
  "h-[42px] rounded-[10px] px-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

const Q = ({ children }: { children: React.ReactNode }) => (
  <h3 className="mb-2 mt-6 text-sm font-semibold leading-5 text-ink first:mt-0">{children}</h3>
);

/** 회의 결정 기록 양식. 지원이 필요 없으면 단계·담당자·계획은 받지 않는다. */
export function DecisionForm({ value, onChange }: { value: Decision; onChange: (value: Decision) => void }) {
  const set = (patch: Partial<Decision>) => onChange({ ...value, ...patch });
  const setRow = (i: number, patch: Partial<PlanRow>) =>
    set({ plan: value.plan.map((r, j) => (j === i ? { ...r, ...patch } : r)) });

  return (
    <Card className="p-[22px]">
      <h2 className="mb-[22px] text-[17px] font-bold leading-6 text-ink">회의 결정 기록</h2>

      <Q>1. 지원이 필요한가요?</Q>
      <div role="group" aria-label="지원이 필요한가요?" className="flex gap-2">
        <button
          type="button"
          aria-pressed={value.needed}
          onClick={() => set({ needed: true, tier: value.tier ?? 2 })}
          className={`${choice} ${value.needed ? TIER_ON[1] : OFF}`}
        >
          필요해요
        </button>
        <button
          type="button"
          aria-pressed={!value.needed}
          onClick={() => set({ needed: false })}
          className={`${choice} ${!value.needed ? TIER_ON[1] : OFF}`}
        >
          아니요, 관찰 유지
        </button>
      </div>

      {value.needed ? (
        <>
          <Q>2. 지원 단계 (MTSS)</Q>
          <div role="group" aria-label="지원 단계" className="flex gap-2">
            {([1, 2, 3] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={value.tier === t}
                onClick={() => set({ tier: t })}
                className={`${choice} !px-[18px] ${value.tier === t ? TIER_ON[t] : OFF}`}
              >
                {TIER_LABEL[t]}
              </button>
            ))}
          </div>

          <Q>3. 사례 담당자</Q>
          <input
            aria-label="사례 담당자"
            className={`${inputClass} max-w-[320px]`}
            value={value.owner}
            onChange={(e) => set({ owner: e.target.value })}
          />

          <Q>4. 지원 계획</Q>
          <div className="overflow-x-auto rounded-[10px] border border-line-soft">
            <table className="w-full min-w-[520px] border-collapse text-sm">
              <thead>
                <tr className="bg-th text-xs font-semibold text-muted">
                  <th scope="col" className="w-[54%] px-3 py-2.5 text-left">무엇을</th>
                  <th scope="col" className="w-[22%] px-3 py-2.5 text-left">누가</th>
                  <th scope="col" className="w-[24%] px-3 py-2.5 text-left">언제까지</th>
                  <th scope="col" className="w-9"><span className="sr-only">삭제</span></th>
                </tr>
              </thead>
              <tbody>
                {value.plan.map((row, i) => (
                  <tr key={i} className="border-t border-line-soft">
                    <td><input aria-label={`계획 ${i + 1} 무엇을`} className={cellInput} value={row.what} onChange={(e) => setRow(i, { what: e.target.value })} placeholder="예: 주 1회 개별 상담" /></td>
                    <td><input aria-label={`계획 ${i + 1} 누가`} className={cellInput} value={row.who} onChange={(e) => setRow(i, { who: e.target.value })} placeholder="상담교사" /></td>
                    <td><input aria-label={`계획 ${i + 1} 언제까지`} className={cellInput} value={row.until} onChange={(e) => setRow(i, { until: e.target.value })} placeholder="11월 26일" /></td>
                    <td className="text-center">
                      <button
                        type="button"
                        aria-label={`계획 ${i + 1} 삭제`}
                        disabled={value.plan.length === 1}
                        onClick={() => set({ plan: value.plan.filter((_, j) => j !== i) })}
                        className="inline-flex size-7 items-center justify-center rounded-md text-muted hover:bg-danger-soft hover:text-danger focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-muted"
                      >
                        <X aria-hidden className="size-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            type="button"
            onClick={() => set({ plan: [...value.plan, { what: "", who: "", until: "" }] })}
            className="mt-2 inline-flex h-[38px] items-center rounded-[9px] border border-dashed border-dash-line bg-surface px-4 text-[13px] font-semibold text-brand hover:bg-brand-row focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <Plus aria-hidden className="mr-1 size-3.5" />
            계획 추가
          </button>
        </>
      ) : (
        <p className="mt-4 rounded-[10px] bg-th px-3.5 py-3 text-[13px] leading-5 text-ink-2">
          관찰 유지로 정하면 지원 단계와 지원 계획은 기록하지 않아요. 다음 점검일에 새 기록을 다시 살펴요.
        </p>
      )}

      <Q>{value.needed ? "5. 다음 점검일" : "다음 점검일"}</Q>
      <input
        aria-label="다음 점검일"
        className={`${inputClass} max-w-[320px]`}
        value={value.nextCheck}
        placeholder="예: 11월 26일 (목)"
        onChange={(e) => set({ nextCheck: e.target.value })}
      />

      <Q>회의 메모</Q>
      <textarea
        aria-label="회의 메모"
        rows={3}
        value={value.memo}
        onChange={(e) => set({ memo: e.target.value })}
        placeholder="논의 내용을 짧게 적어요. 판단이나 진단보다 확인한 사실 위주로."
        className="w-full resize-none rounded-[10px] border border-line bg-surface px-3 py-2.5 text-sm text-ink placeholder:text-placeholder focus-visible:outline-2 focus-visible:outline-brand"
      />
    </Card>
  );
}
