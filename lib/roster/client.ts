import type { CommitResult, Preview, RosterInput } from "./types";

/** FastAPI의 `detail`: 문자열 또는 필드 오류 배열 */
export type ApiDetail = string | Array<{ loc?: Array<string | number>; msg?: string }> | undefined;

export class RosterApiError extends Error {
  /** 0이면 네트워크 오류(응답을 받지 못함) */
  status: number;
  detail: ApiDetail;

  constructor(message: string, status: number, detail?: ApiDetail) {
    super(message);
    this.name = "RosterApiError";
    this.status = status;
    this.detail = detail;
  }
}

async function sendRoster<T>(
  action: "preview" | "commit",
  input: RosterInput,
  reviewId: string | undefined,
  signal?: AbortSignal,
): Promise<T> {
  const body = new FormData();
  body.set("school_id", input.schoolId);
  body.set("year", String(input.year));
  if (input.pdf) body.set("pdf", input.pdf);
  if (input.xlsx) body.set("xlsx", input.xlsx);
  if (reviewId) body.set("review_id", reviewId);

  let response: Response;
  try {
    // 상대 경로: Next의 프록시 Route Handler가 로컬 API(127.0.0.1:8766)로 전달한다.
    response = await fetch(`/api/roster/imports/${action}`, { method: "POST", body, signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new RosterApiError("서버에 연결하지 못했어요.", 0);
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new RosterApiError(
      typeof payload?.detail === "string"
        ? payload.detail
        : `명렬표 처리에 실패했습니다 (${response.status}).`,
      response.status,
      payload?.detail,
    );
  }
  return payload as T;
}

export const previewRoster = (input: RosterInput, signal?: AbortSignal) =>
  sendRoster<Preview>("preview", input, undefined, signal);

export function commitRoster(input: RosterInput, preview: Preview, signal?: AbortSignal) {
  if (!preview.can_commit) {
    throw new Error("불일치 항목을 해결한 뒤 다시 미리보기 하세요.");
  }
  return sendRoster<CommitResult>("commit", input, preview.review_id, signal);
}
