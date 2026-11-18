/**
 * 클라우드 OpenAPI(학맞통 클라우드)를 부르는 유일한 HTTP 계층. 브라우저가 API 서버를 직접 호출한다
 * (Next Route Handler·로컬 서버를 거치지 않는다). 개발 중에는 Apidog mock을 기본값으로 쓰고,
 * 실제 서버로 바꿀 때는 NEXT_PUBLIC_API_BASE만 바꾼다.
 */
export const API_BASE = (
  process.env.NEXT_PUBLIC_API_BASE ?? "https://mock.apidog.com/m1/1406992-1417011-default"
).replace(/\/$/, "");

export class ApiError extends Error {
  /** 0이면 네트워크 오류(응답을 받지 못함) */
  status: number;
  /** 명세의 ErrorResponse.code (예: AUTHENTICATION_REQUIRED) */
  code: string | undefined;

  constructor(status: number, code?: string) {
    super(code ?? `HTTP ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

type Query = Record<string, string | number | boolean | null | undefined>;

export type RequestOptions = {
  query?: Query;
  body?: unknown;
  /** 중복 제출을 막는 멱등 키가 필요한 요청(명세의 idempotency-key 헤더) */
  idempotent?: boolean;
  signal?: AbortSignal;
};

function withQuery(path: string, query?: Query) {
  if (!query) return path;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== null && value !== undefined && value !== "") params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `${path}?${text}` : path;
}

export async function http<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["content-type"] = "application/json";
  if (options.idempotent) headers["idempotency-key"] = crypto.randomUUID();

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${withQuery(path, options.query)}`, {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      cache: "no-store",
      credentials: "include",
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(0);
  }
  if (response.status === 204) return undefined as T;
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, payload?.code);
  return payload as T;
}

export const get = <T>(path: string, query?: Query, signal?: AbortSignal) => http<T>("GET", path, { query, signal });
export const post = <T>(path: string, body?: unknown, options: Omit<RequestOptions, "body"> = {}) =>
  http<T>("POST", path, { ...options, body: body ?? {} });
export const put = <T>(path: string, body: unknown) => http<T>("PUT", path, { body });
export const patch = <T>(path: string, body: unknown) => http<T>("PATCH", path, { body });
export const del = <T>(path: string) => http<T>("DELETE", path);
