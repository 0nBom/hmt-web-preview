import type { DevSessionInput, StudentSummary } from "./types";

export class CloudApiError extends Error {
  /** 0이면 네트워크 오류 */
  status: number;
  /** 명세의 ErrorResponse.code (예: AUTHENTICATION_REQUIRED) */
  code: string | undefined;

  constructor(status: number, code?: string) {
    super(code ?? `HTTP ${status}`);
    this.name = "CloudApiError";
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init?: RequestInit, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    // 같은 출처 상대 경로. Next 프록시가 쿠키를 그대로 로컬 API에 전달한다.
    response = await fetch(path, { ...init, signal, cache: "no-store", credentials: "same-origin" });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new CloudApiError(0);
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new CloudApiError(response.status, payload?.code);
  return payload as T;
}

export const getStudents = (signal?: AbortSignal) => request<StudentSummary[]>("/api/students", undefined, signal);

export const startDevSession = (input: DevSessionInput, signal?: AbortSignal) =>
  request<{ state: string; login_id: string }>(
    "/api/dev/session",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        school_id: input.schoolId,
        year: input.year,
        ...(input.grade ? { grade: input.grade } : {}),
        ...(input.classroom ? { classroom: input.classroom } : {}),
      }),
    },
    signal,
  );

export const endSession = (signal?: AbortSignal) =>
  request<{ state: string }>("/api/auth/logout", { method: "POST" }, signal);
