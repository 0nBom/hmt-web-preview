import type { StudentRosterEntry } from "@/lib/api/types";

export type RosterPhoto = NonNullable<StudentRosterEntry["photo"]>;

/** 서버 한도: 사진 1장 200KiB. 여유를 두고 120KiB 아래로 줄인다. */
export const PHOTO_MAX_BYTES = 200 * 1024;
const PHOTO_TARGET_BYTES = 120 * 1024;

export class PhotoError extends Error {}

const blobToBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1] ?? "");
    r.onerror = () => reject(new PhotoError("사진을 읽지 못했어요."));
    r.readAsDataURL(blob);
  });

const toBlob = (canvas: HTMLCanvasElement, quality: number) => new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", quality));

/** 사진을 줄여 JPEG로 만든다(서버 한도 아래로, EXIF는 다시 그리면서 사라진다). */
export async function compressPhoto(file: File): Promise<RosterPhoto> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new PhotoError("이미지를 열지 못했어요. PNG나 JPEG 파일인지 확인해 주세요.");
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
  throw new PhotoError(`사진을 ${PHOTO_MAX_BYTES / 1024}KiB 아래로 줄이지 못했어요. 더 작은 사진을 써 주세요.`);
}
