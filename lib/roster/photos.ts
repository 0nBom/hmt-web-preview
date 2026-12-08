import type { StudentRosterEntry } from "@/lib/api/types";
import { STUDENT_ROSTER_MAX, STUDENT_ROSTER_PHOTO_MAX } from "@/lib/api/types";
import type { ParsedStudent } from "./students";

export type RosterPhoto = NonNullable<StudentRosterEntry["photo"]>;

/** 서버 한도: 사진 1장 200KiB. 요청 본문은 6MiB라 사진 글자 수 합을 이 값 아래로 묶어 보낸다. */
export const PHOTO_MAX_BYTES = 200 * 1024;
const PHOTO_TARGET_BYTES = 120 * 1024;
const REQUEST_PHOTO_CHARS = 5_000_000;

const pad = (n: number) => String(n).padStart(2, "0");
const stemOf = (name: string) => name.replace(/\.[^.]+$/, "").normalize("NFC").trim();

/** 파일 이름으로 학생을 찾는 열쇠: 학번(20312), 1-2-12 · 1_2_12, 이름(이름이 겹치지 않을 때만). */
function keysOf(s: ParsedStudent, uniqueName: boolean): string[] {
  const keys = [`${s.grade}${pad(s.class_no)}${pad(s.student_no)}`, `${s.grade}-${s.class_no}-${s.student_no}`];
  if (s.name && uniqueName) keys.push(s.name.normalize("NFC"));
  return keys;
}

export type PhotoMatch = {
  /** 명단 줄 번호 → 사진 파일 */
  byLine: Map<number, File>;
  /** 어느 학생과도 이어지지 않은 파일 이름 */
  unmatched: string[];
  /** 한 학생에게 사진이 둘 이상이라 첫 번째만 쓴 경우 */
  duplicated: string[];
};

/** 사진 파일 이름을 학생과 이어 준다. */
export function matchPhotos(files: File[], students: ParsedStudent[]): PhotoMatch {
  const nameCount = new Map<string, number>();
  for (const s of students) if (s.name) nameCount.set(s.name.normalize("NFC"), (nameCount.get(s.name.normalize("NFC")) ?? 0) + 1);
  const index = new Map<string, ParsedStudent>();
  for (const s of students) for (const k of keysOf(s, s.name ? nameCount.get(s.name.normalize("NFC")) === 1 : false)) if (!index.has(k)) index.set(k, s);

  const byLine = new Map<number, File>();
  const unmatched: string[] = [];
  const duplicated: string[] = [];
  for (const f of files) {
    const stem = stemOf(f.name).replace(/_/g, "-");
    const hit = index.get(stem);
    if (!hit) unmatched.push(f.name);
    else if (byLine.has(hit.line)) duplicated.push(f.name);
    else byLine.set(hit.line, f);
  }
  return { byLine, unmatched, duplicated };
}

export class PhotoError extends Error {}

const blobToBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1] ?? "");
    r.onerror = () => reject(new PhotoError("사진을 읽지 못했어요."));
    r.readAsDataURL(blob);
  });

const toBlob = (canvas: HTMLCanvasElement, quality: number) => new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", quality));

/** 사진을 줄여 JPEG로 만든다(서버 한도 200KiB 아래, EXIF는 다시 그리면서 사라진다). */
export async function compressPhoto(file: File): Promise<RosterPhoto> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new PhotoError(`${file.name}: 이미지를 열지 못했어요. PNG나 JPEG 파일인지 확인해 주세요.`);
  }
  try {
    let scale = Math.min(1, 640 / Math.max(bitmap.width, bitmap.height));
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new PhotoError("이 브라우저에서는 사진을 줄일 수 없어요.");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      for (const q of [0.85, 0.7, 0.55]) {
        const blob = await toBlob(canvas, q);
        if (blob && blob.size <= PHOTO_TARGET_BYTES) return { mime: "image/jpeg", content_base64: await blobToBase64(blob) };
      }
      scale *= 0.8;
    }
  } finally {
    bitmap.close();
  }
  throw new PhotoError(`${file.name}: 사진을 ${PHOTO_MAX_BYTES / 1024}KiB 아래로 줄이지 못했어요. 더 작은 사진을 써 주세요.`);
}

/** `at`부터 한 번에 보낼 항목 수: 500명, 사진 50장, 사진 글자 수 합 한도 중 먼저 닿는 것까지. */
export function chunkSize(entries: StudentRosterEntry[], at: number): number {
  let photos = 0;
  let chars = 0;
  let n = 0;
  for (let i = at; i < entries.length && n < STUDENT_ROSTER_MAX; i += 1) {
    const size = entries[i].photo?.content_base64.length ?? 0;
    if (size > 0 && (photos >= STUDENT_ROSTER_PHOTO_MAX || chars + size > REQUEST_PHOTO_CHARS)) break;
    if (size > 0) {
      photos += 1;
      chars += size;
    }
    n += 1;
  }
  return Math.max(n, 1);
}
