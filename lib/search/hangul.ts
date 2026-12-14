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
 * 3. 마지막 글자만 입력 중이어도 찾는다. 앞부분은 글자 그대로 들어 있어야 하고, 마지막 글자는 자모로 풀었을 때
 *    그 자리의 글자와 앞부분이 같으면 된다 ("김ㅁ"·"김미" → 김민수, "가" → 각).
 *    글자 경계를 넘어서는 맞추지 않는다. 자모를 이어 붙여 찾으면 "강"이 "가을"에, "상"이 "사이"에 맞는 오류가 생긴다.
 *
 * 질의가 비어 있으면 모두 맞는다. 목록 하나에 여러 글자(이름·메모 등)를 넘기면 하나라도 맞으면 된다.
 */
export function createMatcher(query: string): (text: string | readonly string[]) => boolean {
  const q = squash(query);
  if (!q) return () => true;
  const choseongOnly = CHOSEONG_ONLY.test(q);
  const head = q.slice(0, -1);
  const lastJamo = disassemble(q.slice(-1));
  /** 앞부분은 그대로 있고, 그 바로 뒤 글자가 마지막 글자를 입력하는 중인 모습인 곳이 있는가 */
  const typingLast = (text: string) => {
    for (let i = text.indexOf(head); i !== -1 && i + head.length < text.length; i = text.indexOf(head, i + 1)) {
      if (disassemble(text[i + head.length]).startsWith(lastJamo)) return true;
    }
    return false;
  };
  const one = (raw: string) => {
    const text = squash(raw);
    if (text.includes(q)) return true;
    if (choseongOnly) return getChoseong(text).includes(q);
    return typingLast(text);
  };
  return (text) => (typeof text === "string" ? one(text) : text.some(one));
}

/** 한 번만 거를 때 쓰는 줄임. 같은 질의로 여러 번 맞출 때는 createMatcher를 한 번 만들어 쓴다. */
export const matchesText = (text: string | readonly string[], query: string) => createMatcher(query)(text);
