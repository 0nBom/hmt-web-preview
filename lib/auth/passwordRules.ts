/**
 * 새 비밀번호 규칙. 백엔드 OpenAPI(`IssuedActivationInput.password`·`RecoveryPasswordInput.password`·
 * `ActionInput.new_password`: minLength 15, maxLength 128)와 docs/authentication-spec.md의 정책을 따른다.
 * 공백·긴 암호문을 허용하고, 문자 종류 조합 규칙은 없다. 유출됐거나 흔한 비밀번호는 서버가 거절한다(PASSWORD_POLICY).
 */
export const PASSWORD_MIN = 15;
export const PASSWORD_MAX = 128;

export const PASSWORD_HINT = `${PASSWORD_MIN}~${PASSWORD_MAX}자로 정해 주세요. 글자 종류 조합은 따로 정하지 않지만 흔하거나 유출된 비밀번호는 쓸 수 없어요. 공백도 쓸 수 있어요.`;

/** 새 비밀번호가 길이 규칙에 맞지 않으면 안내 문구를, 맞으면 null을 돌려준다. 서버처럼 글자(코드 포인트) 수로 센다. */
export function newPasswordProblem(password: string): string | null {
  const length = [...password].length;
  if (length < PASSWORD_MIN) return `비밀번호는 ${PASSWORD_MIN}자 이상으로 정해 주세요. (지금 ${length}자)`;
  if (length > PASSWORD_MAX) return `비밀번호는 ${PASSWORD_MAX}자까지 쓸 수 있어요. (지금 ${length}자)`;
  return null;
}
