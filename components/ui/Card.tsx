import type { HTMLAttributes } from "react";

export function Card({ className = "", ...rest }: HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={`rounded-2xl border border-line bg-surface ${className}`}
      {...rest}
    />
  );
}

export function CardHeader({
  title,
  aside,
}: {
  title: string;
  aside?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 pt-3 pb-2.5">
      <h2 className="text-base font-semibold leading-[22px] text-ink">{title}</h2>
      {aside ? <div className="text-xs text-muted">{aside}</div> : null}
    </div>
  );
}
