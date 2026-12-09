/** 회의 결정 1·2번(지원 필요 여부·단계)과 서버의 지원 수준을 오간다. 관찰 유지는 MONITOR로 남는다. 지원 계획은 서버에서 선택 항목이라 웹에서는 입력받지 않는다. */
export type Stage = "UNIVERSAL" | "TARGETED" | "INTENSIVE";
export const STAGES: { level: Stage; label: string }[] = [
  { level: "UNIVERSAL", label: "1 보편" },
  { level: "TARGETED", label: "2 선별" },
  { level: "INTENSIVE", label: "3 집중" },
];
const NEED = "지원이 필요해요";
const KEEP = "아니요, 관찰 유지";

export const conclusionOf = (need: boolean, stage: Stage | null) =>
  need ? `${NEED}${stage ? ` · ${STAGES.find((s) => s.level === stage)?.label ?? ""}` : ""}` : KEEP;

export function parseConclusion(text: string): { need: boolean | null; stage: Stage | null } {
  if (text.startsWith(NEED)) return { need: true, stage: STAGES.find((s) => text.includes(s.label.slice(2)))?.level ?? null };
  if (text.startsWith(KEEP)) return { need: false, stage: null };
  return { need: null, stage: null };
}
