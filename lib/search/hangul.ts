import { disassemble, getChoseong } from "es-hangul";

const CHOSEONG_ONLY = /^[ㄱ-ㅎ]+$/;
/** 대소문자와 공백은 구분하지 않는다. */
const squash = (text: string) => text.toLowerCase().replace(/\s+/g, "");

/**
 * 화면에서 글자를 찾는 검색의 공용 규칙. 클라이언트에서 목록을 걸러 보여 주는 검색은 모두 이것을 쓴다.
 * (서버가 검색해 돌려주는 곳은 서버의 규칙을 따르므로 쓰지 않는다.)
 *
 * 아래 중 하나라도 맞으면 찾은 것으로 본다. 질의는 한 번만 가공하고, 항목마다 같은 matcher를 쓴다.
 * 1. 글자가 그대로 들어 있다 ("민수" → 김민수)
 * 2. 질의가 모두 초성이면 초성으로 맞는다 ("ㄱㅁㅅ" → 김민수)
 * 3. 자모로 풀어서 들어 있다. 마지막 글자를 입력하는 중이어도 찾는다 ("김ㅁ"·"김미" → 김민수)
 *    입력 중인 글자를 받아 주려는 것이라 받침이 없는 글자는 받침 있는 글자와도 맞는다("가" → 각).
 *
 * 질의가 비어 있으면 모두 맞는다. 목록 하나에 여러 글자(이름·메모 등)를 넘기면 하나라도 맞으면 된다.
 */
export function createMatcher(query: string): (text: string | readonly string[]) => boolean {
  const q = squash(query);
  if (!q) return () => true;
  const choseongOnly = CHOSEONG_ONLY.test(q);
  const jamo = disassemble(q);
  const one = (raw: string) => {
    const text = squash(raw);
    if (text.includes(q)) return true;
    if (choseongOnly) return getChoseong(text).includes(q);
    return disassemble(text).includes(jamo);
  };
  return (text) => (typeof text === "string" ? one(text) : text.some(one));
}

/** 한 번만 거를 때 쓰는 줄임. 같은 질의로 여러 번 맞출 때는 createMatcher를 한 번 만들어 쓴다. */
export const matchesText = (text: string | readonly string[], query: string) => createMatcher(query)(text);
