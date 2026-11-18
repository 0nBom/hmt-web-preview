import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "outline" | "outlineBrand" | "dark" | "inverse";
type Size = "sm" | "md";

const VARIANT: Record<Variant, string> = {
  primary: "bg-brand border-brand text-white hover:bg-brand-dark",
  outline: "bg-surface border-line text-ink hover:bg-canvas",
  outlineBrand: "bg-surface border-brand text-brand hover:bg-brand-row",
  dark: "bg-dark border-dark text-white hover:bg-black",
  inverse: "bg-white border-white text-danger hover:bg-danger-soft",
};

const SIZE: Record<Size, string> = {
  sm: "h-[34px] px-3.5 text-[13px] rounded-[9px]",
  md: "h-10 px-4 text-sm rounded-[10px]",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export function Button({
  variant = "outline",
  size = "md",
  className = "",
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center whitespace-nowrap border font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT[variant]} ${SIZE[size]} ${className}`}
      {...rest}
    />
  );
}
