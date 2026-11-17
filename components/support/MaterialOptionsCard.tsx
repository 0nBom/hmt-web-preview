import { Card } from "@/components/ui/Card";
import { Toggle } from "@/components/ui/Toggle";
import type { MaterialOptions } from "./MaterialDocument";

const ROWS: { key: keyof MaterialOptions; label: string }[] = [
  { key: "memo", label: "관찰 메모 원문 포함" },
  { key: "role", label: "기록자 직무 표시" },
  { key: "photo", label: "학생 사진 포함" },
];

/** 회의자료에 넣을 내용을 고르는 스위치들 */
export function MaterialOptionsCard({
  value,
  onChange,
}: {
  value: MaterialOptions;
  onChange: (value: MaterialOptions) => void;
}) {
  return (
    <Card className="p-[18px]">
      <h2 className="text-base font-semibold leading-[22px] text-ink">자료에 넣을 내용</h2>
      <ul className="mt-3.5 flex flex-col gap-[18px]">
        {ROWS.map(({ key, label }) => (
          <li key={key} className="flex items-center justify-between gap-3 text-sm text-ink">
            {label}
            <Toggle label={label} checked={value[key]} onChange={(checked) => onChange({ ...value, [key]: checked })} />
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs leading-[18px] text-muted">
        자료 열람과 출력은 모두 기록되고, 출력물에는 출력자·시각이 워터마크로 들어가요.
      </p>
    </Card>
  );
}
