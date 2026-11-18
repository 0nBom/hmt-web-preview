import type { CrisisAlert, MeetingSummary, Observation, StudentSummary, SupportLevel } from "@/lib/api/types";

/** 명세의 관찰 영역. S는 강점이라 감지·영역별 통계에서 뺀다. */
export const AREAS = ["L", "E", "B", "H", "F"] as const;
export type Area = (typeof AREAS)[number];
export const AREA_NAME: Record<string, string> = {
  L: "학습",
  E: "정서·심리",
  B: "행동·관계",
  H: "건강·기본생활",
  F: "가정·환경",
  S: "강점",
};
export const AREA_SHORT: Record<Area, string> = { L: "L 학습", E: "E 정서", B: "B 관계", H: "H 건강", F: "F 가정" };

export const SUPPORT_LEVELS: SupportLevel[] = ["NONE", "UNIVERSAL", "MONITOR", "TARGETED", "INTENSIVE"];
export const SUPPORT_LEVEL_LABEL: Record<SupportLevel, string> = {
  NONE: "지원 없음",
  UNIVERSAL: "보편",
  MONITOR: "관찰",
  TARGETED: "선별",
  INTENSIVE: "집중",
};

/** KST(UTC+9) 기준 날짜 조각. 서버·브라우저 시간대가 달라도 같은 값이 나온다. */
export function kst(iso: string) {
  const d = new Date(new Date(iso).getTime() + 9 * 60 * 60 * 1000);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), hh: d.getUTCHours(), mm: d.getUTCMinutes() };
}
export const monthKey = (iso: string) => {
  const { y, m } = kst(iso);
  return y * 12 + (m - 1);
};
export const shortDate = (iso: string) => {
  const { m, d } = kst(iso);
  return Number.isNaN(m) ? "-" : `${m}/${d}`;
};
export const longDate = (iso: string) => {
  const { y, m, d, hh, mm } = kst(iso);
  return Number.isNaN(m) ? iso : `${y}년 ${m}월 ${d}일 ${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
};

export type DetectedStudent = {
  id: string;
  name: string;
  reference: string | null;
  /** 강점(S)을 뺀 관찰 건수 */
  total: number;
  areas: Record<Area, number>;
  firstAt: string;
  lastAt: string;
  /** 최근 순. 강점도 포함한다 */
  observations: Observation[];
  alerts: CrisisAlert[];
  /** 아직 확인하지 않은 위기 알림 */
  openAlerts: CrisisAlert[];
};

const emptyAreas = (): Record<Area, number> => ({ L: 0, E: 0, B: 0, H: 0, F: 0 });
const byTimeDesc = (a: { created_at: string }, b: { created_at: string }) => b.created_at.localeCompare(a.created_at);

/**
 * 감지 학생: 명세에는 감지 규칙 API가 없어서, 담당 학생 중 강점(S)이 아닌 관찰 기록이 있거나 위기 알림이 올라온 학생을 낸다.
 * 위기 알림이 아직 확인되지 않은 학생이 맨 앞, 그다음 최근 기록 순.
 */
export function detectStudents(students: StudentSummary[], observations: Observation[], alerts: CrisisAlert[]): DetectedStudent[] {
  const names = new Map(students.map((s) => [s.id, s]));
  const ids = new Set<string>();
  for (const o of observations) if (o.category !== "S") ids.add(o.student_id);
  for (const a of alerts) ids.add(a.student_id);

  const result: DetectedStudent[] = [...ids].map((id) => {
    const own = observations.filter((o) => o.student_id === id).sort(byTimeDesc);
    const mine = alerts.filter((a) => a.student_id === id).sort(byTimeDesc);
    const problem = own.filter((o) => o.category !== "S");
    const areas = emptyAreas();
    for (const o of problem) areas[o.category as Area] += 1;
    const times = [...problem.map((o) => o.created_at), ...mine.map((a) => a.created_at)].sort();
    const found = names.get(id);
    return {
      id,
      name: found?.display_name ?? `학생 ${id}`,
      reference: found?.reference ?? null,
      total: problem.length,
      areas,
      firstAt: times[0] ?? "",
      lastAt: times[times.length - 1] ?? "",
      observations: own,
      alerts: mine,
      openAlerts: mine.filter((a) => !a.acknowledged_at),
    };
  });
  return result.sort((a, b) => b.openAlerts.length - a.openAlerts.length || b.lastAt.localeCompare(a.lastAt));
}

export type PeriodId = "month" | "lastMonth" | "semester";
export const PERIODS: { id: PeriodId; label: string }[] = [
  { id: "month", label: "이번 달" },
  { id: "lastMonth", label: "지난 달" },
  { id: "semester", label: "이번 학기" },
];

export type SummaryView = {
  months: { key: number; label: string }[];
  /** 달마다 처음 감지된 학생 수 */
  monthly: number[];
  /** 막대를 강조할 달(months의 인덱스) */
  highlight: number[];
  detected: number;
  crisis: number;
  periodLabel: string;
  areas: { code: Area; count: number }[];
  levels: Record<SupportLevel, number>;
  meetings: { draft: number; finalized: number };
};

/**
 * 기간은 "가장 최근 기록이 있는 달"을 이번 달로 본다(현재 시각을 쓰지 않아 화면이 데이터로만 정해진다).
 * 지원 단계 분포는 확정된 회의의 지원 수준을 센 현재 값이다.
 */
export function summarize(
  detected: DetectedStudent[],
  observations: Observation[],
  alerts: CrisisAlert[],
  meetings: MeetingSummary[],
  period: PeriodId,
): SummaryView {
  const stamps = [...observations.map((o) => o.created_at), ...alerts.map((a) => a.created_at)].filter((t) => !Number.isNaN(new Date(t).getTime()));
  const latest = stamps.length ? Math.max(...stamps.map(monthKey)) : null;
  const months =
    latest === null
      ? []
      : Array.from({ length: 6 }, (_, i) => {
          const key = latest - 5 + i;
          return { key, label: `${(key % 12) + 1}월` };
        });
  const last = months.length - 1;
  const idx = period === "month" ? [last] : period === "lastMonth" ? [last - 1] : [last - 2, last - 1, last];
  const inPeriod = (iso: string) => idx.some((i) => months[i] && months[i].key === monthKey(iso));

  const monthly = months.map((m) => detected.filter((s) => s.firstAt && monthKey(s.firstAt) === m.key).length);
  const levels = { NONE: 0, UNIVERSAL: 0, MONITOR: 0, TARGETED: 0, INTENSIVE: 0 } as Record<SupportLevel, number>;
  for (const m of meetings) if (m.state === "FINALIZED" && m.support_level) levels[m.support_level] += 1;

  return {
    months,
    monthly,
    highlight: idx.filter((i) => i >= 0),
    detected: detected.filter((s) => s.firstAt && inPeriod(s.firstAt)).length,
    crisis: alerts.filter((a) => inPeriod(a.created_at)).length,
    periodLabel: PERIODS.find((p) => p.id === period)?.label ?? "",
    areas: AREAS.map((code) => ({
      code,
      count: observations.filter((o) => o.category === code && inPeriod(o.created_at)).length,
    })),
    levels,
    meetings: {
      draft: meetings.filter((m) => m.state === "DRAFT").length,
      finalized: meetings.filter((m) => m.state === "FINALIZED").length,
    },
  };
}
