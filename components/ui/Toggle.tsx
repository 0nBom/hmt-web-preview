/** 켜고 끄는 스위치. 라벨은 바깥에서 aria-label로 붙인다. */
export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-10 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
        checked ? "bg-brand" : "bg-switch-off"
      }`}
    >
      <span
        aria-hidden
        className={`absolute top-[3px] size-[18px] rounded-full bg-white transition-[left] ${checked ? "left-[19px]" : "left-[3px]"}`}
      />
    </button>
  );
}
