/**
 * 클라우드 API를 부르는 유일한 HTTP 계층. 브라우저는 같은 출처의 상대 경로(`/api/...`)만 부르고,
 * 개발 서버(dev.hmt.kro.kr)로의 전달은 Next 프록시(next.config.ts의 rewrites)가 맡는다.
 * 세션·흐름 쿠키는 HttpOnly라서 JS가 읽지 않고, 브라우저가 같은 출처 요청에 알아서 붙인다.
 */
import { hasReauthHandler, requestReauth } from "./reauth";

/** 명세의 ErrorDetail: 어느 입력(field)이 왜 틀렸는지 */
export type ErrorDetail = { field: string; code: string; message: string };

export class ApiError extends Error {
  /** 0이면 네트워크 오류(응답을 받지 못함) */
  status: number;
  /** 명세의 ErrorResponse.code (예: AUTHENTICATION_REQUIRED) */
  code: string | undefined;
  /** 서버가 사용자에게 보여 주라고 보낸 한국어 설명(ErrorResponse.message) */
  serverMessage: string | undefined;
  /** 입력 필드별 오류(ErrorResponse.errors) */
  details: ErrorDetail[];

  constructor(status: number, code?: string, serverMessage?: string, details: ErrorDetail[] = []) {
    super(code ?? `HTTP ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.serverMessage = serverMessage;
    this.details = details;
  }
}

/** 오류 본문(`{code, message, errors}`)을 ApiError로. 형식이 다르면 있는 값만 쓴다. */
function toApiError(status: number, payload: unknown): ApiError {
  const p = (payload ?? {}) as { code?: unknown; message?: unknown; errors?: unknown };
  const details = Array.isArray(p.errors)
    ? p.errors.filter((e): e is ErrorDetail => typeof e?.message === "string").map((e) => ({ field: String(e.field ?? ""), code: String(e.code ?? ""), message: e.message }))
    : [];
  return new ApiError(status, typeof p.code === "string" ? p.code : undefined, typeof p.message === "string" ? p.message : undefined, details);
}

/** 값이 배열이면 같은 이름을 반복해서 보낸다(`?school_id=a&school_id=b`). */
type Query = Record<string, string | number | boolean | null | undefined | readonly string[]>;

export type RequestOptions = {
  query?: Query;
  body?: unknown;
  /** 파일을 담은 multipart 본문. Content-Type(boundary)은 브라우저가 정한다. */
  form?: FormData;
  /** 중복 제출을 막는 멱등 키가 필요한 요청(명세의 idempotency-key 헤더) */
  idempotent?: boolean;
  /** 같은 요청을 다시 보낼 때 쓰는 멱등 키. 없으면 요청마다 새로 만든다. */
  idempotencyKey?: string;
  signal?: AbortSignal;
};

function withQuery(path: string, query?: Query) {
  if (!query) return path;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (Array.isArray(value)) {
      for (const v of value) params.append(key, v);
    } else if (value !== null && value !== undefined && value !== "") {
      params.set(key, String(value));
    }
  }
  const text = params.toString();
  return text ? `${path}?${text}` : path;
}

/** 상태를 바꾸는 요청에 붙이는 CSRF 토큰. GET /api/auth/bootstrap이 흐름 쿠키와 함께 내려 준다. 메모리에만 둔다. */
let csrfToken: string | null = null;
/** 진행 중인 토큰 요청. 동시에 여러 요청이 토큰을 필요로 해도 부트스트랩은 한 번만 부른다. */
let csrfLoading: Promise<string> | null = null;

function loadCsrf(signal?: AbortSignal): Promise<string> {
  // 한 호출자의 취소가 다른 호출자까지 막지 않도록 공유하는 요청에는 signal을 걸지 않는다.
  csrfLoading ??= (async () => {
    try {
      const response = await fetch("/api/auth/bootstrap", { cache: "no-store", credentials: "same-origin" });
      const payload = await response.json().catch(() => null);
      if (!response.ok || typeof payload?.csrf_token !== "string") throw toApiError(response.status, payload);
      csrfToken = payload.csrf_token;
      return payload.csrf_token as string;
    } finally {
      csrfLoading = null;
    }
  })();
  if (!signal) return csrfLoading;
  return new Promise<string>((resolve, reject) => {
    const abort = () => reject(new DOMException("aborted", "AbortError"));
    if (signal.aborted) return abort();
    signal.addEventListener("abort", abort, { once: true });
    csrfLoading!.then(resolve, reject).finally(() => signal.removeEventListener("abort", abort));
  });
}

/** 로그인이 필요한 응답인지. 상태코드가 401이 아니어도 세션이 필요하다는 코드면 로그인으로 보낸다. */
const SESSION_CODES = new Set(["AUTHENTICATION_REQUIRED", "PRIMARY_AUTH_REQUIRED", "MFA_REQUIRED"]);
const sessionLost = (status: number, code: unknown) => status === 401 || (typeof code === "string" && SESSION_CODES.has(code));

/** 패스키를 다시 확인하면 되는 응답 코드. 세션은 살아 있으므로 로그인 화면으로 보내지 않고 모달로 확인한 뒤 요청을 다시 보낸다. */
const REAUTH_CODES = new Set(["FRESH_MFA_REQUIRED", "MFA_REQUIRED"]);
/** 로그인·패스키 절차 자체의 요청은 재확인 모달을 거치지 않는다(자기 자신을 다시 부르는 것을 막는다). */
const NO_REAUTH_PATHS = ["/api/auth/login", "/api/auth/logout", "/api/auth/passkey/", "/api/auth/activation", "/api/auth/session", "/api/auth/bootstrap"];

/**
 * 막힌 요청을 어떻게 할지: retry(재확인 끝, 다시 보냄) · declined(사용자가 취소, 오류 그대로) · none(재확인 대상 아님).
 */
async function recover(path: string, code: unknown): Promise<"retry" | "declined" | "none"> {
  if (typeof code !== "string" || !REAUTH_CODES.has(code) || !hasReauthHandler()) return "none";
  if (NO_REAUTH_PATHS.some((p) => path.startsWith(p))) return "none";
  return (await requestReauth()) ? "retry" : "declined";
}

/** 이미 로그인 화면이면 다시 보내지 않는다. 그 밖의 화면에서 세션이 없으면(401) 로그인 화면으로 보낸다. */
function redirectToLogin() {
  if (typeof window === "undefined" || window.location.pathname.startsWith("/login") || window.location.pathname.startsWith("/password-reset")) return;
  const next = `${window.location.pathname}${window.location.search}`;
  // 훅 밖(HTTP 계층)에서 부르므로 router를 쓸 수 없어서, 전체 새로고침으로 로그인 화면에 간다.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`/login?next=${encodeURIComponent(next)}`);
}

async function send(method: string, path: string, options: RequestOptions, token: string | null): Promise<Response> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined && !options.form) headers["content-type"] = "application/json";
  if (options.idempotent || options.idempotencyKey) headers["idempotency-key"] = options.idempotencyKey ?? crypto.randomUUID();
  if (token) headers["x-csrf-token"] = token;
  return fetch(withQuery(path, options.query), {
    method,
    headers,
    body: options.form ?? (options.body === undefined ? undefined : JSON.stringify(options.body)),
    cache: "no-store",
    credentials: "same-origin",
    signal: options.signal,
  });
}

export const http = <T>(method: string, path: string, options: RequestOptions = {}) => request<T>(method, path, options, false);

async function request<T>(method: string, path: string, options: RequestOptions, reauthed: boolean): Promise<T> {
  const unsafe = method !== "GET" && method !== "HEAD";
  let response: Response;
  try {
    let token = unsafe ? (csrfToken ?? (await loadCsrf(options.signal))) : null;
    response = await send(method, path, options, token);
    // 토큰이 오래됐을 수 있어 CSRF 거부면 한 번만 새로 받아 다시 보낸다.
    if (unsafe && response.status === 403) {
      const peek = await response.clone().json().catch(() => null);
      if (peek?.code === "CSRF_REJECTED") {
        token = await loadCsrf(options.signal);
        response = await send(method, path, options, token);
      }
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    if (error instanceof ApiError) throw error;
    throw new ApiError(0);
  }
  if (response.status === 204) return undefined as T;
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const outcome = reauthed ? "none" : await recover(path, payload?.code);
    if (outcome === "retry") return request<T>(method, path, options, true);
    if (outcome === "none" && sessionLost(response.status, payload?.code) && !path.startsWith("/api/auth/")) redirectToLogin();
    throw toApiError(response.status, payload);
  }
  return payload as T;
}

/**
 * 파일(PDF 등)을 돌려주는 POST. 성공하면 바이너리와 서버가 정한 파일 이름·`X-Export-Id`를 돌려준다.
 * 실패 응답은 JSON `{code}`라서 다른 요청과 같은 ApiError로 던진다.
 */
export async function postForFile(path: string, body: unknown, reauthed = false): Promise<{ blob: Blob; exportId: string | null }> {
  let response: Response;
  try {
    const token = csrfToken ?? (await loadCsrf());
    response = await send("POST", path, { body }, token);
    if (response.status === 403) {
      const peek = await response.clone().json().catch(() => null);
      if (peek?.code === "CSRF_REJECTED") response = await send("POST", path, { body }, await loadCsrf());
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(0);
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const outcome = reauthed ? "none" : await recover(path, payload?.code);
    if (outcome === "retry") return postForFile(path, body, true);
    if (outcome === "none" && sessionLost(response.status, payload?.code)) redirectToLogin();
    throw toApiError(response.status, payload);
  }
  return { blob: await response.blob(), exportId: response.headers.get("x-export-id") };
}

/** 파일(XLSX 양식 등)을 돌려주는 GET. 실패 응답은 JSON `{code}`라서 ApiError로 던진다. */
export async function getForFile(path: string, reauthed = false): Promise<Blob> {
  let response: Response;
  try {
    response = await fetch(path, { cache: "no-store", credentials: "same-origin" });
  } catch {
    throw new ApiError(0);
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const outcome = reauthed ? "none" : await recover(path, payload?.code);
    if (outcome === "retry") return getForFile(path, true);
    if (outcome === "none" && sessionLost(response.status, payload?.code)) redirectToLogin();
    throw toApiError(response.status, payload);
  }
  return response.blob();
}

export const get = <T>(path: string, query?: Query, signal?: AbortSignal) => http<T>("GET", path, { query, signal });
export const post = <T>(path: string, body?: unknown, options: Omit<RequestOptions, "body"> = {}) =>
  http<T>("POST", path, { ...options, body: body ?? {} });
export const put = <T>(path: string, body: unknown, options: Omit<RequestOptions, "body"> = {}) => http<T>("PUT", path, { ...options, body });
export const patch = <T>(path: string, body: unknown) => http<T>("PATCH", path, { body });
/** 서버가 쓰기 요청에 application/json을 요구하므로 본문이 없어도 `{}`를 보낸다(없으면 415 JSON_REQUIRED). */
export const del = <T>(path: string) => http<T>("DELETE", path, { body: {} });
/** 파일을 multipart/form-data로 보내는 POST. */
export const postForm = <T>(path: string, form: FormData, signal?: AbortSignal) => http<T>("POST", path, { form, signal });
