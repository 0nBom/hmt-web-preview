import type { AdminAccount, IssuedAccount, School } from "./types";

export class PlatformApiError extends Error {
  /** 0이면 네트워크 오류 */
  status: number;
  /** 명세 스타일의 ErrorResponse.code */
  code: string | undefined;

  constructor(status: number, code?: string) {
    super(code ?? `HTTP ${status}`);
    this.name = "PlatformApiError";
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init?: RequestInit, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, { ...init, signal, cache: "no-store" });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new PlatformApiError(0);
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new PlatformApiError(response.status, payload?.code);
  return payload as T;
}

export const getSchools = (signal?: AbortSignal) => request<School[]>("/api/platform/schools", undefined, signal);

export const getAdminAccounts = (signal?: AbortSignal) =>
  request<AdminAccount[]>("/api/platform/school-admins", undefined, signal);

/** 학교 선택만으로 발급한다. 아이디는 서버가 `영문 코드 + 2자리 숫자`로 만든다. */
export const issueAdminAccount = (schoolCode: string, signal?: AbortSignal) =>
  request<IssuedAccount>(
    "/api/platform/school-admins",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ school_code: schoolCode }),
    },
    signal,
  );
