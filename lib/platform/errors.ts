import { PlatformApiError } from "./client";

export type DescribedError = { title: string; message: string };

export function describeError(error: unknown): DescribedError {
  if (!(error instanceof PlatformApiError)) {
    return { title: "요청에 실패했어요", message: "알 수 없는 오류예요. 다시 시도해 주세요." };
  }
  switch (error.code) {
    case "SCHOOL_ADMIN_LIMIT_REACHED":
      return {
        title: "더 발급할 수 없어요",
        message: "이 학교는 학교 관리자 아이디(01~99)를 모두 발급했어요.",
      };
    case "NOT_FOUND":
      return { title: "학교를 찾을 수 없어요", message: "목록을 새로 불러온 뒤 다시 선택해 주세요." };
    case "INVALID_SCHOOL_CODE":
      return {
        title: "아이디를 만들 수 없어요",
        message: "이 학교의 영문 코드로는 로그인 아이디 규칙(영문·숫자·._-)에 맞는 아이디를 만들 수 없어요.",
      };
    case "INVALID_REQUEST":
      return { title: "요청 형식이 올바르지 않아요", message: "학교를 다시 선택해 주세요." };
  }
  if (error.status === 0 || error.status >= 500) {
    return { title: "서버에 연결하지 못했어요", message: "잠시 뒤 다시 시도해 주세요." };
  }
  return { title: "요청에 실패했어요", message: `서버가 오류(${error.status})를 돌려줬어요.` };
}
