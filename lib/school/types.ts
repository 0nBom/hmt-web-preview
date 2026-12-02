import type { AccountState } from "@/lib/api/types";
import type { PermissionId } from "./permissions";

/** 학교 관리자가 지금 일하고 있는 학교(GET /api/school-admin/overview). */
export type SchoolContext = {
  school: { school_id: string; name: string };
  /** 지금 로그인한 학교 관리자 아이디 */
  admin_login_id: string;
};

/** 역할은 클라우드 명세에 없는 화면 전용 개념이라 브라우저 메모리에서만 다룬다(roleStore). */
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

/** 교직원 계정: 서버(user_id·상태·이름) + 화면 전용 역할 지정(role_ids) */
export type StaffAccount = {
  user_id: string;
  login_id: string;
  name: string | null;
  state: AccountState;
  role_ids: string[];
};

/** 발급·재발급 직후 한 번만 보이는 활성화 코드. 다시 조회할 수 없다. */
export type IssuedStaff = {
  login_id: string;
  name: string;
  activation_code: string;
  expires_in: number;
};
