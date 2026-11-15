/** 서버에 `학교 이름-영문 학교 코드`로 저장된 학교를 이름과 코드로 나눈 것. */
export type School = {
  name: string;
  /** 영문 학교 코드. 규칙이 없어서 대소문자·숫자가 섞일 수 있다. */
  code: string;
  /** 지금까지 발급한 학교 관리자 계정 수 */
  issued: number;
  /** 다음에 발급될 아이디(영문 코드 소문자 + 2자리 숫자). 한도(99개)를 넘으면 null */
  next_login_id: string | null;
};

export type AdminAccountStatus = "PENDING" | "ACTIVE";

export type AdminAccount = {
  login_id: string;
  school: { name: string; code: string };
  /** 활성화 대기(PENDING)는 아직 활성화 코드로 비밀번호를 정하지 않은 상태 */
  status: AdminAccountStatus;
  /** ISO 8601 (UTC) */
  issued_at: string;
};

/** 발급 직후 한 번만 내려오는 응답. activation_code는 다시 조회할 수 없다. */
export type IssuedAccount = {
  login_id: string;
  school: { name: string; code: string };
  /** 43자 일회용 활성화 코드 (클라우드 명세의 ActivationRequest.activation_code와 같은 길이) */
  activation_code: string;
  issued_at: string;
};
