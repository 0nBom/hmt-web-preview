import type { DetectedStudent, ObsRecord, StrengthItem } from "./types";

export const AREA_NAME: Record<string, string> = {
  L: "학습",
  E: "정서·심리",
  B: "행동·관계",
  H: "건강·기본생활",
  F: "가정·환경",
  S: "강점",
  C: "위기",
};

const AREA_ORDER = ["C", "L", "E", "B", "H", "F", "S"];
const dateKey = (d: { m: number; d: number }) => d.m * 100 + d.d;
const fmt = (d: { m: number; d: number }) => `${d.m}/${d.d}`;

export type AreaSummaryRow = { area: string; staff: number; items: string; first: string; last: string };

/** 영역별 관찰 요약: 기록한 직무 수, 주로 기록된 항목, 처음·마지막 날짜 */
export function areaSummary(student: DetectedStudent): AreaSummaryRow[] {
  type Item = { code: string; label: string; role: string; date: { m: number; d: number } };
  const all: Item[] = [
    ...student.records.map((r: ObsRecord) => ({ code: r.code, label: r.label, role: r.role, date: r.date })),
    ...student.strengths.map((x: StrengthItem) => ({ code: x.code, label: x.label, role: x.role, date: x.date })),
  ];
  const byArea = new Map<string, Item[]>();
  for (const it of all) byArea.set(it.code[0], [...(byArea.get(it.code[0]) ?? []), it]);

  return [...byArea.entries()]
    .sort((a, b) => AREA_ORDER.indexOf(a[0]) - AREA_ORDER.indexOf(b[0]))
    .map(([area, items]) => {
      const labels = [...new Map(items.sort((a, b) => a.code.localeCompare(b.code)).map((i) => [i.label, i])).keys()];
      const dates = items.map((i) => dateKey(i.date)).sort((a, b) => a - b);
      const pick = (k: number) => fmt({ m: Math.floor(k / 100), d: k % 100 });
      const first = pick(dates[0]);
      const last = pick(dates[dates.length - 1]);
      return {
        area,
        staff: new Set(items.map((i) => i.role)).size,
        items: labels.join(", "),
        first,
        last,
      };
    });
}

/** 1. 감지 사유 문장 */
export function detectionSentence(student: DetectedStudent, tierLine: string): string {
  const crisisCount = student.records.filter((r) => r.code.startsWith("C")).length;
  if (student.crisis) {
    return `위기(${student.crisis.code}) 기록이 즉시 알림으로 올라와 감지됐어요. 위기(C) 기록은 ${crisisCount}건이에요. 현재 지원 단계: ${tierLine}`;
  }
  return `${AREA_NAME[student.area]}(${student.area}) 영역을 서로 다른 교직원 ${student.staffCount}명이 ${student.days}일 안에 기록해 감지됐어요. 위기(C) 기록은 없어요. 현재 지원 단계: ${tierLine}`;
}

export const timelineRecords = (student: DetectedStudent) =>
  [...student.records].sort((a, b) => dateKey(b.date) - dateKey(a.date));

export const recordText = (r: ObsRecord) => `${r.label} · ${r.place}${r.intensity ? ` · 강도 ${r.intensity}` : ""}`;
export const recordDate = (r: ObsRecord) => fmt(r.date);
