export const MAX_STAFF = 999;

/**
 * 교직원 아이디: 영문 코드(소문자) + `-t` + 3자리 숫자. 학교 관리자 아이디(코드+2자리)와 형식이 달라 겹치지 않는다.
 * 이미 발급된 번호의 최댓값 다음 번호를 쓰고, 999를 넘으면 null. 서버가 정하고 화면은 예상 값만 보여 준다.
 */
export function nextStaffLoginId(code: string, taken: string[]): string | null {
  const prefix = `${code.toLowerCase()}-t`;
  const used = taken
    .filter((id) => id.startsWith(prefix) && /^\d{3}$/.test(id.slice(prefix.length)))
    .map((id) => Number(id.slice(prefix.length)));
  const next = (used.length ? Math.max(...used) : 0) + 1;
  return next > MAX_STAFF ? null : `${prefix}${String(next).padStart(3, "0")}`;
}
