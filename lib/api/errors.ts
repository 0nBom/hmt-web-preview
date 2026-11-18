import { ApiError } from "./http";

export type DescribedError = { title: string; message: string; needsSession?: boolean };

/** 명세의 오류 코드·상태를 화면 문구로 바꾼다. 화면별 코드는 `extra`로 먼저 매칭한다. */
export function describeError(error: unknown, extra: Record<string, DescribedError> = {}): DescribedError {
  if (!(error instanceof ApiError)) {
    return { title: "요청에 실패했어요", message: "알 수 없는 오류예요. 다시 시도해 주세요." };
  }
  if (error.code && extra[error.code]) return extra[error.code];
  switch (error.code) {
    case "AUTHENTICATION_REQUIRED":
      return { title: "로그인이 필요해요", message: "세션이 없거나 만료됐어요.", needsSession: true };
    case "PRIMARY_AUTH_REQUIRED":
      return { title: "아이디·비밀번호 인증이 필요해요", message: "먼저 로그인해 주세요.", needsSession: true };
    case "MFA_REQUIRED":
      return { title: "추가 인증이 필요해요", message: "패스키 등 추가 인증을 마친 뒤 다시 열어 주세요.", needsSession: true };
    case "STATE_CONFLICT":
      return { title: "계정 상태를 확인해 주세요", message: "현재 계정 상태에서는 이 작업을 할 수 없어요." };
    case "AUTH_SERVICE_UNAVAILABLE":
    case "AUTH_SERVICE_BUSY":
      return { title: "인증 서비스에 연결할 수 없어요", message: "잠시 뒤 다시 시도해 주세요." };
    case "RATE_LIMITED":
      return { title: "요청이 너무 많아요", message: "잠시 기다린 뒤 다시 시도해 주세요." };
    case "INVALID_REQUEST":
      return { title: "입력값을 확인해 주세요", message: "요청 형식이 올바르지 않아요." };
  }
  switch (error.status) {
    case 0:
      return { title: "서버에 연결하지 못했어요", message: "네트워크를 확인한 뒤 다시 시도해 주세요." };
    case 401:
      return { title: "로그인이 필요해요", message: "세션이 없거나 만료됐어요.", needsSession: true };
    case 403:
      return { title: "권한이 없어요", message: "이 작업을 할 수 있는 계정으로 로그인해 주세요." };
    case 404:
      return { title: "대상을 찾을 수 없어요", message: "목록을 새로 불러온 뒤 다시 시도해 주세요." };
    case 409:
      return { title: "지금은 할 수 없어요", message: "상태가 바뀌었을 수 있어요. 새로고침한 뒤 다시 시도해 주세요." };
    case 422:
      return { title: "입력값을 확인해 주세요", message: "요청 형식이 올바르지 않아요." };
    case 429:
      return { title: "요청이 너무 많아요", message: "잠시 기다린 뒤 다시 시도해 주세요." };
  }
  if (error.status >= 500) {
    return { title: "서버가 응답하지 않아요", message: "잠시 뒤 다시 시도해 주세요." };
  }
  return { title: "요청에 실패했어요", message: `서버가 오류(${error.status})를 돌려줬어요.` };
}

export const needsSession = (error: unknown) => error instanceof ApiError && describeError(error).needsSession === true;
