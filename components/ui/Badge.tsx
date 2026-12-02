type Tone = "neutral" | "warn" | "danger" | "brand" | "lime" | "info";

const TONE: Record<Tone, string> = {
  neutral: "bg-chip text-ink-2",
  warn: "bg-warn-soft text-warn-ink",
  danger: "bg-danger-soft text-danger",
  brand: "bg-brand-soft text-brand-dark",
  lime: "bg-lime-soft text-lime-deep",
  info: "bg-info-soft text-info-ink",
};

export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: Tone;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex h-6 items-center whitespace-nowrap rounded-full px-2.5 text-xs font-bold ${TONE[tone]}`}
    >
      {children}
    </span>
  );
}
