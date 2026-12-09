import { CircleAlert, CircleCheck, Lock, ShieldCheck, TriangleAlert } from "lucide-react";

export type NoticeTone = "info" | "success" | "warn" | "error" | "dark";

export const NOTICE_TONE: Record<NoticeTone, string> = {
  info: "bg-info-soft text-info-ink",
  success: "bg-brand-soft text-brand-dark",
  warn: "bg-warn-soft text-warn-ink",
  error: "bg-danger-soft text-danger",
  dark: "bg-dark text-white",
};

export const NOTICE_ICON = {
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
  tone?: NoticeTone;
  title?: string;
  children?: React.ReactNode;
}) {
  const Icon = NOTICE_ICON[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-[14px] px-4 py-3 text-[13px] leading-[19px] ${NOTICE_TONE[tone]}`}
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div>
        {title ? <p className="font-bold">{title}</p> : null}
        {children ? <div className="whitespace-pre-line">{children}</div> : null}
      </div>
    </div>
  );
}
