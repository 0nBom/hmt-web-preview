/** 자리 표시용 회색 막대. 움직임 줄이기 설정에서는 깜빡이지 않는다. */
export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`rounded-lg bg-line motion-safe:animate-pulse ${className}`} />;
}

type Variant = "list" | "table" | "form";

/**
 * 불러오는 동안 들어올 내용의 모양을 미리 보여 주는 로딩 화면.
 * 스크린리더에는 `label`만 읽히고, 막대는 숨긴다.
 * - list: 카드가 여러 줄(기록·회의 목록)
 * - table: 머리글과 줄이 있는 표
 * - form: 라벨과 입력칸이 있는 설정 화면
 */
export function LoadingBlock({ label, variant = "list" }: { label: string; variant?: Variant }) {
  return (
    <div role="status" aria-busy="true" className="py-2">
      <span className="sr-only">{label}</span>
      {variant === "list" ? (
        <div aria-hidden className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-2.5 rounded-2xl border border-line bg-surface p-4">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          ))}
        </div>
      ) : null}
      {variant === "table" ? (
        <div aria-hidden className="overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line-soft px-4 py-3.5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-9 w-48" />
          </div>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center gap-4 border-t border-line-soft px-4 py-3.5 first:border-t-0">
              <Skeleton className="size-8 shrink-0 rounded-full" />
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-3.5 flex-1" />
              <Skeleton className="h-3.5 w-16" />
            </div>
          ))}
        </div>
      ) : null}
      {variant === "form" ? (
        <div aria-hidden className="space-y-5 rounded-2xl border border-line bg-surface p-[22px]">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-10 w-full max-w-[420px]" />
            </div>
          ))}
          <Skeleton className="h-10 w-28" />
        </div>
      ) : null}
    </div>
  );
}
