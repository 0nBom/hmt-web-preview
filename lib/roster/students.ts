import { STUDENT_ROSTER_MAX } from "@/lib/api/types";

export type ParsedStudent = { line: number; grade: number; class_no: number; student_no: number };
export type ParseResult = { students: ParsedStudent[]; errors: string[] };

/**
 * 한 줄에 한 명, `학년 반 번호`(공백·쉼표·하이픈 구분)로 적은 글을 학생 목록으로 바꾼다.
 * 범위는 명세와 같다: 학년 1~6, 반 1~99, 번호 1~999, 최대 500명. 같은 학년·반·번호는 한 번만 받는다.
 */
export function parseStudents(text: string): ParseResult {
  const students: ParsedStudent[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    const parts = line.split(/[\s,\-]+/).filter(Boolean);
    const nums = parts.map((x) => (/^\d{1,3}$/.test(x) ? Number(x) : NaN));
    const [grade, class_no, student_no] = nums;
    if (parts.length !== 3 || nums.some(Number.isNaN)) return void errors.push(`${i + 1}번째 줄: "학년 반 번호" 세 숫자로 적어 주세요.`);
    if (grade < 1 || grade > 6) return void errors.push(`${i + 1}번째 줄: 학년은 1~6이에요.`);
    if (class_no < 1 || class_no > 99) return void errors.push(`${i + 1}번째 줄: 반은 1~99예요.`);
    if (student_no < 1 || student_no > 999) return void errors.push(`${i + 1}번째 줄: 번호는 1~999예요.`);
    const key = `${grade}-${class_no}-${student_no}`;
    if (seen.has(key)) return void errors.push(`${i + 1}번째 줄: ${grade}학년 ${class_no}반 ${student_no}번이 이미 있어요.`);
    seen.add(key);
    students.push({ line: i + 1, grade, class_no, student_no });
  });
  if (students.length > STUDENT_ROSTER_MAX) errors.push(`한 번에 ${STUDENT_ROSTER_MAX}명까지 올릴 수 있어요.`);
  return { students, errors };
}
