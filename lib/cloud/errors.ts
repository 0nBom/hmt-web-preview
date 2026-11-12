import { CloudApiError } from "./client";

export type DescribedError = {
  title: string;
  message: string;
  /** 세션을 만들거나 다시 로그인해야 하는 오류인지 */
  needsSession?: boolean;
};

/** 명세의 오류 코드(401·409·422·503 등)를 화면 문구로 바꾼다. */
export function describeError(error: unknown): DescribedError {
  if (!(error instanceof CloudApiError)) {
    return { title: "요청에 실패했어요", message: "알 수 없는 오류예요. 다시 시도해 주세요." };
  }
  switch (error.code) {
    case "AUTHENTICATION_REQUIRED":
      return { title: "로그인이 필요해요", message: "세션이 없거나 만료됐어요.", needsSession: true };
    case "PRIMARY_AUTH_REQUIRED":
      return { title: "아이디·비밀번호 인증이 필요해요", message: "먼저 로그인해 주세요.", needsSession: true };
    case "MFA_REQUIRED":
      return { title: "추가 인증이 필요해요", message: "패스키 등 추가 인증을 마친 뒤 다시 열어 주세요.", needsSession: true };
    case "STATE_CONFLICT":
      return { title: "계정 상태를 확인해 주세요", message: "현재 계정 상태에서는 목록을 볼 수 없어요. 잠시 뒤 다시 시도해 주세요." };
    case "AUTH_SERVICE_UNAVAILABLE":
    case "AUTH_SERVICE_BUSY":
      return { title: "인증 서비스에 연결할 수 없어요", message: "잠시 뒤 다시 시도해 주세요." };
    case "RATE_LIMITED":
      return { title: "요청이 너무 많아요", message: "잠시 기다린 뒤 다시 시도해 주세요." };
    case "INVALID_REQUEST":
      return { title: "입력값을 확인해 주세요", message: "요청 형식이 올바르지 않아요." };
  }
  if (error.status === 410) {
    return {
      title: "개발용 세션이 꺼져 있어요",
      message: "로컬 서버를 HMT_LOCAL_DEV_SESSION=1로 실행해야 세션을 만들 수 있어요.",
    };
  }
  if (error.status === 0 || error.status === 502 || error.status >= 500) {
    return {
      title: "서버에 연결하지 못했어요",
      message: "로컬 서버(127.0.0.1:8766)가 켜져 있는지 확인한 뒤 다시 시도해 주세요.",
    };
  }
  return { title: "요청에 실패했어요", message: `서버가 오류(${error.status})를 돌려줬어요.` };
}

/** 401 계열이면 세션 시작 화면을 보여 준다. */
export const needsSession = (error: unknown) =>
  error instanceof CloudApiError && (error.status === 401 || describeError(error).needsSession === true);
