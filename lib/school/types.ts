import type { AccountState } from "@/lib/api/types";

/** 학교 관리자가 지금 일하고 있는 학교(GET /api/school-admin/overview). */
export type SchoolContext = {
  school: { school_id: string; name: string };
  /** 지금 로그인한 학교 관리자 아이디 */
  admin_login_id: string;
};

/** 교직원 계정 목록의 한 줄(서버). 역할은 계정을 펼칠 때 따로 불러온다. */
export type StaffAccount = {
  user_id: string;
  login_id: string;
  name: string | null;
  state: AccountState;
};

/** 발급·재발급 직후 한 번만 보이는 활성화 코드. 다시 조회할 수 없다. */
export type IssuedStaff = {
  /** 임시 비밀번호 초기화 결과면 "password"이고 activation_code에 임시 비밀번호가 들어 있다. */
  kind?: "password";
  login_id: string;
  name: string;
  activation_code: string;
  expires_in: number;
};
