/** 명세의 StaffRosterRequest.file_base64 maxLength(1,398,104자)에 해당하는 원본 파일 크기 상한 */
export const MAX_ROSTER_BYTES = 1024 * 1024;

export const fileSizeLabel = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MiB` : `${Math.max(1, Math.round(bytes / 1024))} KiB`;

/** 파일을 base64 문자열로 읽는다(data URL의 접두사는 뗀다). */
export function toBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const text = String(reader.result);
      resolve(text.slice(text.indexOf(",") + 1));
    };
    reader.readAsDataURL(file);
  });
}
