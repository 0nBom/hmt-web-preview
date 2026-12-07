/** 한 번에 올릴 수 있는 최대 인원. 서버 요청은 500명씩 나눠 보낸다. */
export const STUDENT_UPLOAD_MAX = 5000;

export type ParsedStudent = { line: number; grade: number; class_no: number; student_no: number; name?: string };
export type ParseResult = { students: ParsedStudent[]; errors: string[] };

/** 명세의 범위: 학년 1~6, 반 1~99, 번호 1~999. 맞지 않으면 이유를 돌려준다. */
export function checkStudent(grade: number, class_no: number, student_no: number): string | undefined {
  if (!Number.isInteger(grade) || grade < 1 || grade > 6) return "학년은 1~6이에요.";
  if (!Number.isInteger(class_no) || class_no < 1 || class_no > 99) return "반은 1~99예요.";
  if (!Number.isInteger(student_no) || student_no < 1 || student_no > 999) return "번호는 1~999예요.";
  return undefined;
}

/** 서버가 받는 이름의 최대 길이 */
export const NAME_MAX = 80;

const toNumber = (v: string | undefined) => (v !== undefined && /^\s*\d{1,3}(\.0+)?\s*$/.test(v) ? Number(v) : NaN);

/** 줄 단위 입력을 한곳에서 검증한다. 같은 학년·반·번호는 한 번만 받고, 최대 500명이다. */
function collect(entries: { line: number; cells: [string?, string?, string?]; name?: string }[]): ParseResult {
  const students: ParsedStudent[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const { line, cells, name } of entries) {
    const [grade, class_no, student_no] = cells.map(toNumber);
    if ([grade, class_no, student_no].some(Number.isNaN)) {
      errors.push(`${line}번째 줄: 학년·반·번호를 숫자로 적어 주세요.`);
      continue;
    }
    const problem = checkStudent(grade, class_no, student_no);
    if (problem) {
      errors.push(`${line}번째 줄: ${problem}`);
      continue;
    }
    const key = `${grade}-${class_no}-${student_no}`;
    if (seen.has(key)) {
      errors.push(`${line}번째 줄: ${grade}학년 ${class_no}반 ${student_no}번이 이미 있어요.`);
      continue;
    }
    seen.add(key);
    students.push({ line, grade, class_no, student_no, ...(name ? { name } : {}) });
  }
  if (students.length > STUDENT_UPLOAD_MAX) errors.push(`한 번에 ${STUDENT_UPLOAD_MAX.toLocaleString("ko-KR")}명까지 올릴 수 있어요.`);
  return { students, errors };
}

/**
 * 한 줄에 한 명, `학년 반 번호 [이름]`(공백·쉼표 구분)으로 적은 글을 학생 목록으로 바꾼다.
 * `1-2-3`처럼 하이픈만 쓴 한 덩어리도 읽는다. 하이픈은 음수 부호로 쓰이지 않게 이 형식에서만 나눈다.
 */
export function parseStudents(text: string): ParseResult {
  const entries = text.split(/\r?\n/).flatMap((raw, i) => {
    const line = raw.trim();
    if (!line) return [];
    let parts = line.split(/[\s,]+/).filter(Boolean);
    if (/^\d+-\d+-\d+$/.test(parts[0] ?? "")) parts = [...parts[0].split("-"), ...parts.slice(1)];
    // 앞의 세 값이 학년·반·번호, 나머지는 이름이다. 값이 모자라면 같은 오류 문구로 알린다.
    const cells = (parts.length >= 3 ? parts.slice(0, 3) : ["?"]) as [string?, string?, string?];
    const name = parts.slice(3).join(" ").slice(0, NAME_MAX);
    return [{ line: i + 1, cells, name }];
  });
  return collect(entries);
}

/** 번호 열 후보: 정확히 `번호`·`번`·`student_no`인 열을 먼저, 없으면 `번호`가 들어간 열 중 사물함·전화 등이 아닌 첫 열. */
function findStudentNoColumn(cells: string[]): number {
  const exact = cells.findIndex((c) => /^(번호|번|출석\s*번호|student_?no)$/i.test(c));
  if (exact >= 0) return exact;
  return cells.findIndex((c) => /번호|student_?no/i.test(c) && !/사물함|락커|라커|전화|연락|주민|학번|우편|계좌/.test(c));
}

/**
 * 파일에서 읽은 표(행렬)를 학생 목록으로 바꾼다. 머리글 행에서 `학년`·`반`·`번호`(와 있으면 `이름`) 열을 찾고,
 * 머리글이 없으면 앞의 세 열을 학년·반·번호로 본다. 그 밖의 열은 읽지 않는다.
 */
export function parseTable(rows: string[][]): ParseResult & { header: boolean; ignoredColumns: number; used: string[] } {
  const clean = rows.map((r) => (r ?? []).map((c) => String(c ?? "").trim()));
  let headerAt = -1;
  let cols = { grade: -1, class_no: -1, student_no: -1, name: -1 };
  for (let i = 0; i < Math.min(clean.length, 10); i += 1) {
    const grade = clean[i].findIndex((c) => /학년|grade/i.test(c));
    const class_no = clean[i].findIndex((c) => /^반$|^학급$|^반\s*\(|class/i.test(c));
    const student_no = findStudentNoColumn(clean[i]);
    if (grade >= 0 && class_no >= 0 && student_no >= 0) {
      headerAt = i;
      cols = { grade, class_no, student_no, name: clean[i].findIndex((c) => /^(이름|성명|name)$/i.test(c)) };
      break;
    }
  }
  const hasHeader = headerAt >= 0;
  if (!hasHeader) cols = { grade: 0, class_no: 1, student_no: 2, name: -1 };
  const entries = clean
    .map((cells, i) => ({
      line: i + 1,
      cells: [cells[cols.grade], cells[cols.class_no], cells[cols.student_no]] as [string?, string?, string?],
      name: cols.name >= 0 ? (cells[cols.name] ?? "").slice(0, NAME_MAX) : undefined,
      blank: cells.every((c) => c === ""),
    }))
    .filter((e, i) => i > headerAt && !e.blank);
  const widest = clean.reduce((m, r) => Math.max(m, r.filter((c) => c !== "").length), 0);
  const result = collect(entries);
  if (!hasHeader && entries.length > 0 && result.students.length === 0 && result.errors.length > 0) {
    result.errors.unshift('"학년", "반", "번호" 머리글을 찾지 못했어요. 양식을 받아 그대로 채워 주세요.');
  }
  const used = hasHeader
    ? [cols.grade, cols.class_no, cols.student_no, cols.name].filter((c) => c >= 0).map((c) => clean[headerAt][c])
    : ["1열", "2열", "3열"];
  const usedCount = hasHeader ? used.length : 3;
  return { ...result, header: hasHeader, ignoredColumns: Math.max(0, widest - usedCount), used };
}
