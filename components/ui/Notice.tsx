import { CircleAlert, CircleCheck, Lock, ShieldCheck, TriangleAlert } from "lucide-react";

type Tone = "info" | "success" | "warn" | "error" | "dark";

const TONE: Record<Tone, string> = {
  info: "bg-[#e3eefb] text-[#1d4a7a]",
  success: "bg-brand-soft text-brand-dark",
  warn: "bg-warn-soft text-warn-ink",
  error: "bg-danger-soft text-danger",
  dark: "bg-dark text-white",
};

const ICON = {
  info: ShieldCheck,
  success: CircleCheck,
  warn: TriangleAlert,
  error: CircleAlert,
  dark: Lock,
} as const;

export function Notice({
  tone = "info",
  title,
  children,
}: {
  tone?: Tone;
  title?: string;
  children?: React.ReactNode;
}) {
  const Icon = ICON[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-[14px] px-4 py-3 text-[13px] leading-[19px] ${TONE[tone]}`}
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div>
        {title ? <p className="font-bold">{title}</p> : null}
        {children ? <div className="whitespace-pre-line">{children}</div> : null}
      </div>
    </div>
  );
}
