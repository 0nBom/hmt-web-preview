type Tone = "ink" | "warn" | "danger" | "lime" | "brand";

const TONE: Record<Tone, string> = {
  ink: "text-ink",
  warn: "text-warn-amber",
  danger: "text-danger",
  lime: "text-lime-ink",
  brand: "text-brand-dark",
};

export function StatCard({
  label,
  value,
  tone = "ink",
}: {
  label: string;
  value: string;
  tone?: Tone;
}) {
  return (
    <div className="rounded-[14px] border border-line bg-surface px-4 pt-3.5 pb-3">
      <p className="text-[13px] leading-[18px] text-muted">{label}</p>
      <p className={`mt-0.5 text-[26px] font-bold leading-9 ${TONE[tone]}`}>{value}</p>
    </div>
  );
}
