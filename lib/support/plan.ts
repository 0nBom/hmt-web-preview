/**
 * 회의 결정 기록 중 서버에 전용 칸이 없는 것(사례 담당자·지원 계획 표·다음 점검일)을 support_plan 글 하나로 오간다.
 * 서버는 이 글을 해석하지 않으니, 사람이 읽어도 뜻이 통하는 모양으로 쓴다.
 */
export type PlanRow = { what: string; who: string; due: string };
export type Decision = { owner: string; rows: PlanRow[]; nextCheck: string };

export const emptyRow = (): PlanRow => ({ what: "", who: "", due: "" });
export const emptyDecision = (): Decision => ({ owner: "", rows: [emptyRow()], nextCheck: "" });

const OWNER = "사례 담당자:";
const NEXT = "다음 점검일:";
const ROW = "- ";

export const filledRows = (rows: PlanRow[]) => rows.filter((r) => r.what.trim() || r.who.trim() || r.due.trim());

/** 칸 안의 `|`·`\`는 앞에 `\`를 붙여 칸 구분과 헷갈리지 않게 한다. */
const esc = (v: string) => v.replace(/[\\|]/g, (c) => `\\${c}`);

/** 이스케이프를 지키며 `|`로 나눈다. `\|`와 `\\`는 글자로, 그 밖의 `\`는 그대로 둔다. */
function splitCells(line: string): string[] {
  const cells: string[] = [];
  let cur = "";
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === "\\" && (line[i + 1] === "|" || line[i + 1] === "\\")) {
      cur += line[i + 1];
      i += 1;
    } else if (ch === "|") {
      cells.push(cur);
      cur = "";
    } else cur += ch;
  }
  cells.push(cur);
  return cells;
}

export function serializePlan(d: Decision): string {
  const lines: string[] = [];
  if (d.owner.trim()) lines.push(`${OWNER} ${d.owner.trim()}`);
  if (d.nextCheck.trim()) lines.push(`${NEXT} ${d.nextCheck.trim()}`);
  for (const r of filledRows(d.rows)) lines.push(`${ROW}${esc(r.what.trim())} | ${esc(r.who.trim())} | ${esc(r.due.trim())}`);
  return lines.join("\n");
}

/** 위에서 만든 모양이면 칸별로 읽고, 아니면 글 전체를 계획 한 줄의 '무엇을'로 둔다. */
export function parsePlan(text: string): Decision {
  const result = emptyDecision();
  const rows: PlanRow[] = [];
  const rest: string[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith(OWNER)) result.owner = line.slice(OWNER.length).trim();
    else if (line.startsWith(NEXT)) result.nextCheck = line.slice(NEXT.length).trim();
    else if (line.startsWith(ROW) && line.includes("|")) {
      const [what = "", who = "", ...due] = splitCells(line.slice(ROW.length));
      rows.push({ what: what.trim(), who: who.trim(), due: due.join("|").trim() });
    } else rest.push(line);
  }
  if (rest.length) rows.push({ what: rest.join(" "), who: "", due: "" });
  result.rows = rows.length ? rows : [emptyRow()];
  return result;
}

/** 회의 결정 1·2번(지원 필요 여부·단계)과 서버의 지원 수준을 오간다. 관찰 유지는 MONITOR로 남는다. */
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
