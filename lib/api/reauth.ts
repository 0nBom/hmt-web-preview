/**
 * 로그인 세션은 있는데 서버가 패스키 재확인을 요구할 때(FRESH_MFA_REQUIRED·MFA_REQUIRED) 쓰는 연결점.
 * HTTP 계층은 모달을 모르고, 화면 쪽(ReauthModal)이 핸들러를 등록한다. 핸들러가 true를 돌려주면 막혔던 요청을 한 번 다시 보낸다.
 */
type Handler = () => Promise<boolean>;

let handler: Handler | null = null;
let pending: Promise<boolean> | null = null;

export function setReauthHandler(next: Handler): () => void {
  handler = next;
  return () => {
    if (handler === next) handler = null;
  };
}

export const hasReauthHandler = () => handler !== null;

/** 재확인을 요청한다. 동시에 막힌 요청이 여러 개여도 모달은 하나만 띄우고 같은 결과를 나눠 쓴다. */
export function requestReauth(): Promise<boolean> {
  if (!handler) return Promise.resolve(false);
  pending ??= handler().finally(() => {
    pending = null;
  });
  return pending;
}
