/** 명세(AccountIssueRequest·AccountContactInput)의 입력 규칙. 폼이 요청 전에 같은 기준으로 먼저 알려 준다. */
export const LOGIN_ID = /^[a-zA-Z0-9._-]{3,64}$/;
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** 휴대폰은 하이픈 없는 숫자 11자리(010으로 시작). 사람이 하이픈·공백을 넣어도 `normalizePhone`으로 먼저 걷어 낸다. */
export const PHONE = /^010[0-9]{8}$/;
export const NAME_MAX = 50;

export const normalizePhone = (value: string) => value.replace(/[\s-]/g, "");

export type ContactFields = { login_id: string; name: string; email: string; phone: string };

/** 계정 발급 폼 공통 검증. 오류가 없는 필드는 undefined. */
export function validateContact(form: ContactFields) {
  return {
    login_id: LOGIN_ID.test(form.login_id) ? undefined : "영문·숫자·._- 3~64자로 입력해 주세요.",
    name: form.name.trim().length >= 1 && form.name.trim().length <= NAME_MAX ? undefined : `이름을 1~${NAME_MAX}자로 입력해 주세요.`,
    email: form.email.length <= 254 && EMAIL.test(form.email) ? undefined : "이메일 형식을 확인해 주세요.",
    phone: PHONE.test(normalizePhone(form.phone)) ? undefined : "010으로 시작하는 휴대폰 번호 11자리를 입력해 주세요.",
  };
}
