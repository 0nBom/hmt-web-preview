import { randomBytes, randomUUID } from "node:crypto";
import { isPermissionId, type PermissionId } from "@/lib/school/permissions";
import { ROLE_TEMPLATES } from "@/lib/school/roleTemplates";
import type { IssuedStaff, Role, RoleInput, SchoolContext, StaffAccount } from "@/lib/school/types";
import { findSchool, listAccounts } from "./platformMock";

/**
 * 학교 관리자 화면의 모의 서버(개발용 메모리 저장소). 실제 서버로 바꾸면 이 파일과 app/api/school만 교체한다.
 *
 * 역할과 교직원 계정은 **학교 코드**를 키로 저장한다. 학교 관리자 계정이 달라도 같은 학교면 같은 역할 목록을 본다.
 * 학교마다 처음 쓸 때 역할 템플릿의 복사본이 만들어지고, 그 뒤에는 학교가 자유롭게 고치거나 삭제한다.
 */
export class SchoolError extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(code);
  }
}

export const MAX_ROLES = 50;
export const MAX_STAFF = 999;
const NAME_MAX = 30;
const DESCRIPTION_MAX = 200;

type SchoolState = { roles: Omit<Role, "member_count">[]; staff: StaffAccount[] };
const globalState = globalThis as unknown as { __hmtSchoolMock?: Map<string, SchoolState> };
const schools = () => (globalState.__hmtSchoolMock ??= new Map());

/** 모의 로그인: 헤더가 없으면 부산소프트웨어마이스터고등학교의 bssmhigh01로 본다. */
export const DEFAULT_ADMIN = "bssmhigh01";

/**
 * `x-preview-admin` 헤더(개발용)로 학교 관리자 계정을 바꿔 볼 수 있다.
 * 플랫폼 화면에서 발급한 계정이면 그 학교로, 기본 계정(bssmhigh01)이면 bssmhigh로 해석한다.
 */
export function resolveContext(adminLoginId: string | null): SchoolContext {
  const id = (adminLoginId ?? DEFAULT_ADMIN).toLowerCase();
  const issued = listAccounts().find((a) => a.login_id === id);
  const code = issued?.school.code ?? (id === DEFAULT_ADMIN ? "bssmhigh" : null);
  const school = code ? findSchool(code) : null;
  if (!school) throw new SchoolError(401, "AUTHENTICATION_REQUIRED");
  return { school, admin_login_id: id };
}

function seedRoles(): SchoolState["roles"] {
  return ROLE_TEMPLATES.map((t) => ({
    id: randomUUID(),
    name: t.name,
    description: t.description,
    permissions: [...t.permissions],
    template_key: t.key,
  }));
}

function stateOf(code: string): SchoolState {
  let state = schools().get(code);
  if (!state) {
    const roles = seedRoles();
    const idOf = (key: string) => roles.find((r) => r.template_key === key)!.id;
    const staff: StaffAccount[] =
      code === "bssmhigh"
        ? [
            { login_id: "bssmhigh-t001", name: "김○○", role_ids: [idOf("homeroom-teacher")], status: "ACTIVE", issued_at: "2026-10-05T01:00:00Z" },
            { login_id: "bssmhigh-t002", name: "이○○", role_ids: [idOf("counselor")], status: "ACTIVE", issued_at: "2026-10-05T01:05:00Z" },
            { login_id: "bssmhigh-t003", name: "박○○", role_ids: [idOf("general-teacher"), idOf("school-violence")], status: "PENDING", issued_at: "2026-11-13T04:20:00Z" },
          ]
        : [];
    state = { roles, staff };
    schools().set(code, state);
  }
  return state;
}

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

function memberCount(state: SchoolState, roleId: string) {
  return state.staff.filter((s) => s.role_ids.includes(roleId)).length;
}

function view(state: SchoolState, role: SchoolState["roles"][number]): Role {
  return { ...role, member_count: memberCount(state, role.id) };
}

function cleanRole(input: unknown): RoleInput {
  if (typeof input !== "object" || input === null) throw new SchoolError(422, "INVALID_REQUEST");
  const { name, description, permissions } = input as Record<string, unknown>;
  const cleanName = typeof name === "string" ? name.trim() : "";
  const cleanDescription = typeof description === "string" ? description.trim() : "";
  if (!cleanName || cleanName.length > NAME_MAX || cleanDescription.length > DESCRIPTION_MAX) {
    throw new SchoolError(422, "INVALID_REQUEST");
  }
  if (!Array.isArray(permissions) || permissions.length === 0) throw new SchoolError(422, "INVALID_REQUEST");
  if (!permissions.every(isPermissionId)) throw new SchoolError(422, "UNKNOWN_PERMISSION");
  return {
    name: cleanName,
    description: cleanDescription,
    permissions: [...new Set(permissions as PermissionId[])],
  };
}

export function listRoles(code: string): Role[] {
  const state = stateOf(code);
  return state.roles.map((r) => view(state, r));
}

/** `{ template_key }`면 기본 역할 템플릿에서, 아니면 `{ name, description, permissions }`로 직접 만든다. */
export function createRole(code: string, input: unknown): Role {
  const state = stateOf(code);
  if (state.roles.length >= MAX_ROLES) throw new SchoolError(409, "ROLE_LIMIT_REACHED");

  const key = typeof input === "object" && input !== null ? (input as { template_key?: unknown }).template_key : undefined;
  let role: SchoolState["roles"][number];
  if (key !== undefined) {
    const template = ROLE_TEMPLATES.find((t) => t.key === key);
    if (!template) throw new SchoolError(404, "NOT_FOUND");
    if (state.roles.some((r) => r.template_key === template.key)) throw new SchoolError(409, "TEMPLATE_ALREADY_ADDED");
    if (state.roles.some((r) => sameName(r.name, template.name))) throw new SchoolError(409, "ROLE_NAME_TAKEN");
    role = {
      id: randomUUID(),
      name: template.name,
      description: template.description,
      permissions: [...template.permissions],
      template_key: template.key,
    };
  } else {
    const clean = cleanRole(input);
    if (state.roles.some((r) => sameName(r.name, clean.name))) throw new SchoolError(409, "ROLE_NAME_TAKEN");
    role = { id: randomUUID(), ...clean, template_key: null };
  }
  state.roles.push(role);
  return view(state, role);
}

export function updateRole(code: string, id: string, input: unknown): Role {
  const state = stateOf(code);
  const role = state.roles.find((r) => r.id === id);
  if (!role) throw new SchoolError(404, "NOT_FOUND");
  const clean = cleanRole(input);
  if (state.roles.some((r) => r.id !== id && sameName(r.name, clean.name))) throw new SchoolError(409, "ROLE_NAME_TAKEN");
  Object.assign(role, clean);
  return view(state, role);
}

/** 교직원에게 지정된 역할은 지울 수 없다. 먼저 계정에서 역할을 빼야 한다. */
export function deleteRole(code: string, id: string): void {
  const state = stateOf(code);
  const index = state.roles.findIndex((r) => r.id === id);
  if (index === -1) throw new SchoolError(404, "NOT_FOUND");
  if (memberCount(state, id) > 0) throw new SchoolError(409, "ROLE_IN_USE");
  state.roles.splice(index, 1);
}

export function listStaff(code: string): StaffAccount[] {
  return [...stateOf(code).staff].sort((a, b) => b.issued_at.localeCompare(a.issued_at) || b.login_id.localeCompare(a.login_id));
}

function cleanRoleIds(state: SchoolState, value: unknown): string[] {
  if (!Array.isArray(value) || value.length === 0 || !value.every((v) => typeof v === "string")) {
    throw new SchoolError(422, "INVALID_REQUEST");
  }
  const ids = [...new Set(value as string[])];
  // 다른 학교의 역할 id를 넣어도 이 학교 역할이 아니면 없는 것으로 본다.
  if (!ids.every((id) => state.roles.some((r) => r.id === id))) throw new SchoolError(404, "ROLE_NOT_FOUND");
  return ids;
}

/** 교직원 아이디: 영문 코드(소문자) + `-t` + 3자리 숫자. 학교 관리자 아이디(코드+2자리)와 형식이 달라 겹치지 않는다. */
export function nextStaffLoginId(code: string, taken: string[]): string | null {
  const prefix = `${code.toLowerCase()}-t`;
  const used = taken
    .filter((id) => id.startsWith(prefix) && /^\d{3}$/.test(id.slice(prefix.length)))
    .map((id) => Number(id.slice(prefix.length)));
  const next = (used.length ? Math.max(...used) : 0) + 1;
  return next > MAX_STAFF ? null : `${prefix}${String(next).padStart(3, "0")}`;
}

export function issueStaff(ctx: SchoolContext, input: unknown): IssuedStaff {
  const state = stateOf(ctx.school.code);
  if (typeof input !== "object" || input === null) throw new SchoolError(422, "INVALID_REQUEST");
  const { name, role_ids } = input as Record<string, unknown>;
  const cleanName = typeof name === "string" ? name.trim() : "";
  if (cleanName.length < 2 || cleanName.length > NAME_MAX) throw new SchoolError(422, "INVALID_REQUEST");
  const roleIds = cleanRoleIds(state, role_ids);

  const loginId = nextStaffLoginId(ctx.school.code, state.staff.map((s) => s.login_id));
  if (loginId === null) throw new SchoolError(409, "STAFF_LIMIT_REACHED");

  const issued_at = new Date().toISOString();
  state.staff.push({ login_id: loginId, name: cleanName, role_ids: roleIds, status: "PENDING", issued_at });
  return {
    login_id: loginId,
    name: cleanName,
    role_ids: roleIds,
    school: ctx.school,
    // 32바이트 → base64url 43자. 서버는 해시만 보관하는 것으로 가정하고 여기서는 보관하지 않는다.
    activation_code: randomBytes(32).toString("base64url"),
    issued_at,
  };
}

export function setStaffRoles(code: string, loginId: string, input: unknown): StaffAccount {
  const state = stateOf(code);
  const account = state.staff.find((s) => s.login_id === loginId);
  if (!account) throw new SchoolError(404, "NOT_FOUND");
  const roleIds = cleanRoleIds(state, typeof input === "object" && input !== null ? (input as { role_ids?: unknown }).role_ids : null);
  account.role_ids = roleIds;
  return account;
}
