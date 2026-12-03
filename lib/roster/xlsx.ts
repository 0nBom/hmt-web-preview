/**
 * 브라우저에서 파일을 표(문자열 행렬)로 읽는다. 외부 라이브러리 없이 XLSX(압축 파일 안의 XML)와 CSV를 읽는다.
 * 파일 내용은 이 함수의 반환값으로만 넘기고 어디에도 저장하지 않는다.
 */
import { STUDENT_UPLOAD_MAX } from "./students";

/** 머리글·빈 줄 여유 100줄을 더한 행 상한. 넘으면 앞부분만 읽지 않고 오류로 알린다. */
const MAX_ROWS = STUDENT_UPLOAD_MAX + 100;
const TOO_MANY_ROWS = `행이 너무 많아요. 한 번에 ${STUDENT_UPLOAD_MAX.toLocaleString("ko-KR")}명까지 올릴 수 있어요.`;
const MAX_INFLATED = 20 * 1024 * 1024;

export class FileReadError extends Error {}

const u16 = (v: DataView, o: number) => v.getUint16(o, true);
const u32 = (v: DataView, o: number) => v.getUint32(o, true);

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") throw new FileReadError("이 브라우저는 XLSX를 읽을 수 없어요. CSV로 저장해서 올려 주세요.");
  const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > MAX_INFLATED) throw new FileReadError("파일이 너무 커요.");
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}

/** ZIP(= XLSX)에서 이름 → 풀린 내용. 필요한 파일만 풀기 위해 읽을 이름을 거른다. */
async function unzip(buffer: ArrayBuffer, want: (name: string) => boolean): Promise<Map<string, Uint8Array>> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i -= 1) {
    if (u32(view, i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new FileReadError("XLSX 파일이 아니에요.");
  const count = u16(view, eocd + 10);
  let p = u32(view, eocd + 16);
  const decoder = new TextDecoder();
  const files = new Map<string, Uint8Array>();
  for (let n = 0; n < count; n += 1) {
    if (u32(view, p) !== 0x02014b50) throw new FileReadError("XLSX 파일이 깨졌어요.");
    const method = u16(view, p + 10);
    const size = u32(view, p + 20);
    const nameLen = u16(view, p + 28);
    const extraLen = u16(view, p + 30);
    const commentLen = u16(view, p + 32);
    const local = u32(view, p + 42);
    const name = decoder.decode(bytes.subarray(p + 46, p + 46 + nameLen));
    p += 46 + nameLen + extraLen + commentLen;
    if (!want(name)) continue;
    if (u32(view, local) !== 0x04034b50) throw new FileReadError("XLSX 파일이 깨졌어요.");
    const start = local + 30 + u16(view, local + 26) + u16(view, local + 28);
    const raw = bytes.subarray(start, start + size);
    if (method === 0) files.set(name, raw);
    else if (method === 8) files.set(name, await inflate(raw));
    else throw new FileReadError("지원하지 않는 XLSX 압축 방식이에요.");
  }
  return files;
}

const colIndex = (ref: string) => {
  let n = 0;
  for (const ch of ref.replace(/[^A-Z]/gi, "").toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
};

const xml = (data: Uint8Array) => new DOMParser().parseFromString(new TextDecoder().decode(data), "application/xml");
/** 네임스페이스와 상관없이 이름이 같은 요소를 모은다. */
const all = (node: Document | Element, name: string) => Array.from(node.getElementsByTagNameNS("*", name));

/** 통합 문서의 첫 탭이 가리키는 시트 파일. 파일 이름 순서는 탭 순서가 아니라서 workbook.xml과 관계 파일로 찾는다. */
function firstSheetPath(files: Map<string, Uint8Array>): string | null {
  const book = files.get("xl/workbook.xml");
  const rels = files.get("xl/_rels/workbook.xml.rels");
  if (!book || !rels) return null;
  const sheet = all(xml(book), "sheet")[0];
  const rid = sheet?.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id") ?? sheet?.getAttribute("r:id");
  if (!rid) return null;
  const rel = all(xml(rels), "Relationship").find((r) => r.getAttribute("Id") === rid);
  const target = rel?.getAttribute("Target");
  if (!target) return null;
  return target.startsWith("/") ? target.slice(1) : `xl/${target}`.replace(/^xl\/\.\.\//, "");
}

async function readXlsx(buffer: ArrayBuffer): Promise<string[][]> {
  const files = await unzip(
    buffer,
    (n) => n === "xl/sharedStrings.xml" || n === "xl/workbook.xml" || n === "xl/_rels/workbook.xml.rels" || /^xl\/worksheets\/sheet\d+\.xml$/.test(n),
  );
  const sheetName = firstSheetPath(files) ?? [...files.keys()].filter((n) => n.startsWith("xl/worksheets/")).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))[0];
  if (!sheetName || !files.has(sheetName)) throw new FileReadError("시트를 찾지 못했어요.");
  const shared = files.has("xl/sharedStrings.xml")
    ? all(xml(files.get("xl/sharedStrings.xml")!), "si").map((si) => all(si, "t").map((t) => t.textContent ?? "").join(""))
    : [];
  const rows: string[][] = [];
  for (const row of all(xml(files.get(sheetName)!), "row")) {
    const r = Number(row.getAttribute("r")) - 1;
    if (!Number.isInteger(r) || r < 0) continue;
    if (r >= MAX_ROWS) {
      if (all(row, "v").some((v) => (v.textContent ?? "").trim() !== "") || all(row, "t").some((t) => (t.textContent ?? "").trim() !== "")) throw new FileReadError(TOO_MANY_ROWS);
      continue;
    }
    const cells: string[] = [];
    for (const c of all(row, "c")) {
      const at = colIndex(c.getAttribute("r") ?? "");
      if (at < 0 || at > 50) continue;
      const type = c.getAttribute("t");
      const v = all(c, "v")[0]?.textContent ?? "";
      cells[at] = type === "s" ? (shared[Number(v)] ?? "") : type === "inlineStr" ? all(c, "t").map((t) => t.textContent ?? "").join("") : v;
    }
    rows[r] = Array.from(cells, (x) => x ?? "");
  }
  return Array.from(rows, (r) => r ?? []);
}

function parseCsv(text: string): string[][] {
  const clean = text.replace(/^﻿/, "");
  const first = clean.split(/\r?\n/, 1)[0] ?? "";
  const delimiter = first.includes("\t") ? "\t" : first.includes(";") && !first.includes(",") ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (quoted) {
      if (ch === '"' && clean[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && clean[i + 1] === "\n") i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      if (rows.length > MAX_ROWS) throw new FileReadError(TOO_MANY_ROWS);
    } else cell += ch;
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  if (rows.length > MAX_ROWS) throw new FileReadError(TOO_MANY_ROWS);
  return rows;
}

/** XLSX나 CSV 파일을 문자열 행렬로 읽는다. 첫 시트만 읽는다. */
export async function readTable(file: File): Promise<string[][]> {
  const buffer = await file.arrayBuffer();
  const head = new Uint8Array(buffer.slice(0, 4));
  if (head[0] === 0x50 && head[1] === 0x4b) return readXlsx(buffer);
  if (/\.xlsx$/i.test(file.name)) throw new FileReadError("XLSX 파일이 아니에요.");
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    // 엑셀이 한글 CSV를 CP949로 저장한 경우
    text = new TextDecoder("euc-kr").decode(buffer);
  }
  return parseCsv(text);
}
