/** 명세: 사진은 PNG/JPEG의 표준 Base64로 최대 20000자(원본 약 15KB), 이미지는 최대 400만 화소다. */
export const MAX_PHOTO_BASE64 = 20_000;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image"));
    };
    img.src = url;
  });
}

const toBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.readAsDataURL(blob);
  });

/**
 * 올린 사진을 서버 한도(Base64 2만 자) 안으로 줄인다. 한도가 매우 작아서 JPEG로 바꿔 가로·세로를 줄이고
 * 화질을 낮춰 가며 맞는 첫 결과를 쓴다. 그래도 안 되면 null.
 */
export async function shrinkPhoto(file: File): Promise<{ mime: "image/jpeg"; base64: string } | null> {
  const img = await loadImage(file);
  for (const longSide of [320, 240, 180, 140, 100, 72]) {
    const scale = Math.min(1, longSide / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.7, 0.5, 0.35]) {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      if (!blob) continue;
      const base64 = await toBase64(blob);
      if (base64.length <= MAX_PHOTO_BASE64) return { mime: "image/jpeg", base64 };
    }
  }
  return null;
}
