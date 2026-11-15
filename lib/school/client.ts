import type { ObservationStats } from "@/lib/stats/types";
import type { IssuedStaff, Role, RoleInput, SchoolContext, StaffAccount } from "./types";

export class SchoolApiError extends Error {
  /** 0이면 네트워크 오류 */
  status: number;
  code: string | undefined;

  constructor(status: number, code?: string) {
    super(code ?? `HTTP ${status}`);
    this.name = "SchoolApiError";
    this.status = status;
    this.code = code;
  }
}

async function request<T>(method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/school${path}`, {
      method,
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new SchoolApiError(0);
  }
  if (response.status === 204) return undefined as T;
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new SchoolApiError(response.status, payload?.code);
  return payload as T;
}

export const getContext = (signal?: AbortSignal) => request<SchoolContext>("GET", "/me", undefined, signal);
export const getRoles = (signal?: AbortSignal) => request<Role[]>("GET", "/roles", undefined, signal);
export const getStaff = (signal?: AbortSignal) => request<StaffAccount[]>("GET", "/staff", undefined, signal);

export const getObservationStats = (signal?: AbortSignal) =>
  request<ObservationStats>("GET", "/stats", undefined, signal);

export const createRole = (input: RoleInput) => request<Role>("POST", "/roles", input);
/** 기본 역할 템플릿에서 이 학교의 역할로 가져온다. */
export const addTemplateRole = (templateKey: string) => request<Role>("POST", "/roles", { template_key: templateKey });
export const updateRole = (id: string, input: RoleInput) =>
  request<Role>("PUT", `/roles/${encodeURIComponent(id)}`, input);
export const deleteRole = (id: string) => request<void>("DELETE", `/roles/${encodeURIComponent(id)}`);

/** 이름과 역할만 보내고, 아이디는 서버가 만든다. */
export const issueStaff = (input: { name: string; role_ids: string[] }) =>
  request<IssuedStaff>("POST", "/staff", input);
export const setStaffRoles = (loginId: string, roleIds: string[]) =>
  request<StaffAccount>("PUT", `/staff/${encodeURIComponent(loginId)}/roles`, { role_ids: roleIds });
