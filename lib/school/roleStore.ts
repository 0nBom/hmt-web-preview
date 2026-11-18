import { ApiError } from "@/lib/api/http";
import { isPermissionId, type PermissionId } from "./permissions";
import { ROLE_TEMPLATES } from "./roleTemplates";
import type { Role, RoleInput } from "./types";

/**
 * 역할·권한과 교직원-역할 지정. 클라우드 명세에는 역할 API가 없어서 이 모듈이 브라우저 메모리에서만 보관한다
 * (새로고침하면 처음 상태로 돌아가고 storage에는 쓰지 않는다). 규칙은 이전 모의 서버와 같다.
 * 실패는 화면이 문구로 바꿀 수 있게 `ApiError(status, code)`로 던진다.
 */
export const MAX_ROLES = 50;
const NAME_MAX = 30;
const DESCRIPTION_MAX = 200;

type StoredRole = Omit<Role, "member_count">;

let roles: StoredRole[] = seed();
/** 계정 아이디(login_id) → 지정된 역할 id */
const assignments = new Map<string, string[]>();

function seed(): StoredRole[] {
  return ROLE_TEMPLATES.map((t) => ({
    id: crypto.randomUUID(),
    name: t.name,
    description: t.description,
    permissions: [...t.permissions],
    template_key: t.key,
  }));
}

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** 지금 목록에 있는 계정(loginIds)에게 지정된 만큼만 센다. */
function view(role: StoredRole, loginIds: string[]): Role {
  const count = loginIds.filter((id) => assignments.get(id)?.includes(role.id)).length;
  return { ...role, member_count: count };
}

function clean(input: RoleInput): RoleInput {
  const name = input.name.trim();
  const description = input.description.trim();
  if (!name || name.length > NAME_MAX || description.length > DESCRIPTION_MAX) throw new ApiError(422, "INVALID_REQUEST");
  if (input.permissions.length === 0) throw new ApiError(422, "INVALID_REQUEST");
  if (!input.permissions.every(isPermissionId)) throw new ApiError(422, "UNKNOWN_PERMISSION");
  return { name, description, permissions: [...new Set<PermissionId>(input.permissions)] };
}

export const listRoles = (loginIds: string[]): Role[] => roles.map((r) => view(r, loginIds));

export function addTemplateRole(key: string, loginIds: string[]): Role {
  if (roles.length >= MAX_ROLES) throw new ApiError(409, "ROLE_LIMIT_REACHED");
  const template = ROLE_TEMPLATES.find((t) => t.key === key);
  if (!template) throw new ApiError(404, "NOT_FOUND");
  if (roles.some((r) => r.template_key === template.key)) throw new ApiError(409, "TEMPLATE_ALREADY_ADDED");
  if (roles.some((r) => sameName(r.name, template.name))) throw new ApiError(409, "ROLE_NAME_TAKEN");
  const role: StoredRole = {
    id: crypto.randomUUID(),
    name: template.name,
    description: template.description,
    permissions: [...template.permissions],
    template_key: template.key,
  };
  roles = [...roles, role];
  return view(role, loginIds);
}

export function createRole(input: RoleInput, loginIds: string[]): Role {
  if (roles.length >= MAX_ROLES) throw new ApiError(409, "ROLE_LIMIT_REACHED");
  const next = clean(input);
  if (roles.some((r) => sameName(r.name, next.name))) throw new ApiError(409, "ROLE_NAME_TAKEN");
  const role: StoredRole = { id: crypto.randomUUID(), ...next, template_key: null };
  roles = [...roles, role];
  return view(role, loginIds);
}

export function updateRole(id: string, input: RoleInput, loginIds: string[]): Role {
  const role = roles.find((r) => r.id === id);
  if (!role) throw new ApiError(404, "NOT_FOUND");
  const next = clean(input);
  if (roles.some((r) => r.id !== id && sameName(r.name, next.name))) throw new ApiError(409, "ROLE_NAME_TAKEN");
  const updated = { ...role, ...next };
  roles = roles.map((r) => (r.id === id ? updated : r));
  return view(updated, loginIds);
}

/** 교직원에게 지정된 역할은 지울 수 없다. 먼저 계정에서 역할을 빼야 한다. */
export function deleteRole(id: string, loginIds: string[]): void {
  const role = roles.find((r) => r.id === id);
  if (!role) throw new ApiError(404, "NOT_FOUND");
  if (view(role, loginIds).member_count > 0) throw new ApiError(409, "ROLE_IN_USE");
  roles = roles.filter((r) => r.id !== id);
}

export const rolesOf = (loginId: string): string[] => assignments.get(loginId) ?? [];

export function assignRoles(loginId: string, roleIds: string[]): void {
  const ids = [...new Set(roleIds)];
  if (ids.length === 0) throw new ApiError(422, "INVALID_REQUEST");
  if (!ids.every((id) => roles.some((r) => r.id === id))) throw new ApiError(404, "ROLE_NOT_FOUND");
  assignments.set(loginId, ids);
}
