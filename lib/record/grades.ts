import type { StudentSummary } from "@/lib/api/types";
import { createMatcher } from "@/lib/search/hangul";

/** 체육복·명찰 색(앱과 같은 값). 학년 카드·띠·점에 쓴다. */
export const GRADE_COLORS: Record<number, { name: string; bg: string; fg: string }> = {
  1: { name: "파랑", bg: "#2A73B8", fg: "#FFFFFF" },
  2: { name: "초록", bg: "#167A65", fg: "#FFFFFF" },
  3: { name: "연두", bg: "#CFE77A", fg: "#3C4A0E" },
};
const FALLBACK = { name: "회색", bg: "#77837F", fg: "#FFFFFF" };
/** 학교가 정한 학년별 색상(학년 → #RRGGBB). 없는 학년은 아래 기본 색을 쓴다. */
export type GradeColorMap = Record<number, string | null | undefined>;

/** 배경색에 읽히는 글자색(흰색 또는 짙은 색). */
export function readableOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.62 ? "#26300F" : "#FFFFFF";
}

export function gradeColor(g: number | null | undefined, custom?: GradeColorMap) {
  const set = g != null ? custom?.[g] : null;
  if (set && /^#[0-9a-fA-F]{6}$/.test(set)) return { name: "", bg: set, fg: readableOn(set) };
  return g != null ? GRADE_COLORS[g] ?? FALLBACK : FALLBACK;
}

export type Placed = StudentSummary & { grade: number; class_no: number; student_no: number };
/** 학년·반·번호를 모두 아는 학생만 찾기 화면에 나온다. */
export const isPlaced = (s: StudentSummary): s is Placed => s.grade != null && s.class_no != null && s.student_no != null;

const pad = (n: number) => String(n).padStart(2, "0");
/** 학번: 학년 + 반(2자리) + 번호(2자리). 2학년 3반 12번 → 20312 */
export const studentCode = (s: Placed) => `${s.grade}${pad(s.class_no)}${pad(s.student_no)}`;
export const placeLabel = (s: Placed) => `${s.grade}학년 ${s.class_no}반 ${s.student_no}번`;

const byPlace = (a: Placed, b: Placed) => a.grade - b.grade || a.class_no - b.class_no || a.student_no - b.student_no || a.display_name.localeCompare(b.display_name, "ko");

/** 숫자만 입력하면 학번 앞자리, 아니면 이름 일부로 찾는다. */
export function searchStudents(list: StudentSummary[], query: string): Placed[] {
  const q = query.trim();
  if (!q) return [];
  const match = createMatcher(q);
  const placed = list.filter(isPlaced);
  const hits = /^\d+$/.test(q) ? placed.filter((s) => studentCode(s).startsWith(q)) : placed.filter((s) => match(s.display_name));
  return hits.sort(byPlace);
}

/** 특정 학년·반의 학생을 번호순으로. */
export function studentsOfClass(list: StudentSummary[], grade: number, classNo: number): Placed[] {
  return list.filter(isPlaced).filter((s) => s.grade === grade && s.class_no === classNo).sort(byPlace);
}

/** 학교급별 학년 수: 초등학교 1~6학년, 중·고등학교 1~3학년. 학교급을 모르면 null. */
export function gradeCountOf(schoolLevel: string | null | undefined): number | null {
  if (schoolLevel === "ELEMENTARY") return 6;
  if (schoolLevel === "MIDDLE" || schoolLevel === "HIGH") return 3;
  return null;
}

/** 화면에 보일 학년·반 목록. 학년은 1~3학년이 항상 보이고 학생 목록에 있는 것을 더한다. 반은 학생 목록에 있는 반만 보인다. */
export function gradesOf(list: StudentSummary[], configured: number[] = []): number[] {
  return [...new Set([1, 2, 3, ...configured, ...list.filter(isPlaced).map((s) => s.grade)])].sort((a, b) => a - b);
}
export function classesOf(list: StudentSummary[], grade: number): number[] {
  return [...new Set([...list.filter(isPlaced).filter((s) => s.grade === grade).map((s) => s.class_no)])].sort((a, b) => a - b);
}
