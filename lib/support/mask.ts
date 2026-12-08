/** 이름의 가운데만 가린다: 홍길동 → 홍*동, 남궁민수 → 남**수, 두 글자는 끝만(김수 → 김*), 한 글자는 그대로. */
export function maskName(name: string): string {
  const chars = [...name.trim()];
  if (chars.length <= 1) return chars.join("");
  if (chars.length === 2) return `${chars[0]}*`;
  return `${chars[0]}${"*".repeat(chars.length - 2)}${chars[chars.length - 1]}`;
}
