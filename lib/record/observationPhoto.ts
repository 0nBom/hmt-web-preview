/** 관찰 메모에 붙이는 사진 한 장의 한도(서버 명세): JPEG·PNG 원본 4 MiB 이하, 2천만 화소 이하. */
export const PHOTO_MAX_BYTES = 4 * 1024 * 1024;
export const PHOTO_MAX_PIXELS = 20_000_000;
export const PHOTO_HELP = "JPEG·PNG 한 장, 4MB·2천만 화소까지 붙일 수 있어요.";

export type PickedPhoto = { mime: "image/jpeg" | "image/png"; content_base64: string; preview: string };
export type PhotoCheck = { ok: true; photo: PickedPhoto } | { ok: false; message: string };

const toBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    // data URL 접두사는 빼고 표준 Base64만 보낸다.
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.readAsDataURL(file);
  });

const size = (url: string) =>
  new Promise<{ width: number; height: number }>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error("image"));
    img.src = url;
  });

/** 고른 파일이 한도 안의 JPEG·PNG인지 확인하고 전송용 Base64와 미리보기 주소를 만든다. */
export async function readObservationPhoto(file: File): Promise<PhotoCheck> {
  if (file.type !== "image/jpeg" && file.type !== "image/png") return { ok: false, message: "JPEG 또는 PNG 사진만 붙일 수 있어요." };
  if (file.size > PHOTO_MAX_BYTES) return { ok: false, message: "사진이 4MB보다 커요. 더 작은 사진을 골라 주세요." };
  const preview = URL.createObjectURL(file);
  try {
    const { width, height } = await size(preview);
    if (width * height > PHOTO_MAX_PIXELS) {
      URL.revokeObjectURL(preview);
      return { ok: false, message: "사진이 너무 커요(2천만 화소 초과). 해상도를 줄여 주세요." };
    }
    return { ok: true, photo: { mime: file.type, content_base64: await toBase64(file), preview } };
  } catch {
    URL.revokeObjectURL(preview);
    return { ok: false, message: "사진을 읽지 못했어요. 다른 파일로 시도해 주세요." };
  }
}
