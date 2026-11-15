import type { PermissionId } from "./permissions";

/** 학교 관리자가 지금 일하고 있는 학교. 역할·교직원은 관리자 계정이 아니라 이 학교에 속한다. */
export type SchoolContext = {
  school: { name: string; code: string };
  /** 지금 로그인한 학교 관리자 아이디 */
  admin_login_id: string;
};

export type Role = {
  id: string;
  name: string;
  description: string;
  permissions: PermissionId[];
  /** 기본 역할 템플릿에서 만든 역할이면 그 키. 직접 만든 역할은 null */
  template_key: string | null;
  /** 이 역할이 지정된 교직원 계정 수 */
  member_count: number;
};

export type RoleInput = {
  name: string;
  description: string;
  permissions: PermissionId[];
};

export type StaffStatus = "PENDING" | "ACTIVE";

export type StaffAccount = {
  login_id: string;
  name: string;
  role_ids: string[];
  status: StaffStatus;
  /** ISO 8601 (UTC) */
  issued_at: string;
};

/** 발급 직후 한 번만 내려오는 응답. activation_code는 다시 조회할 수 없다. */
export type IssuedStaff = {
  login_id: string;
  name: string;
  role_ids: string[];
  school: { name: string; code: string };
  activation_code: string;
  issued_at: string;
};
