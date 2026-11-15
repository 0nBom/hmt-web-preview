import { SchoolApiError } from "./client";

export type DescribedError = { title: string; message: string };

export function describeError(error: unknown): DescribedError {
  if (!(error instanceof SchoolApiError)) {
    return { title: "요청에 실패했어요", message: "알 수 없는 오류예요. 다시 시도해 주세요." };
  }
  switch (error.code) {
    case "ROLE_IN_USE":
      return {
        title: "지정된 역할은 삭제할 수 없어요",
        message: "이 역할을 쓰는 교직원 계정이 있어요. 먼저 계정에서 이 역할을 빼 주세요.",
      };
    case "ROLE_NAME_TAKEN":
      return { title: "같은 이름의 역할이 있어요", message: "다른 이름을 써 주세요." };
    case "ROLE_LIMIT_REACHED":
      return { title: "역할을 더 만들 수 없어요", message: "학교마다 역할은 최대 50개까지 만들 수 있어요." };
    case "TEMPLATE_ALREADY_ADDED":
      return { title: "이미 있는 기본 역할이에요", message: "목록을 새로 불러온 뒤 확인해 주세요." };
    case "ROLE_NOT_FOUND":
      return { title: "역할을 찾을 수 없어요", message: "다른 곳에서 삭제됐을 수 있어요. 목록을 새로 불러온 뒤 다시 골라 주세요." };
    case "NOT_FOUND":
      return { title: "대상을 찾을 수 없어요", message: "다른 곳에서 삭제됐을 수 있어요. 목록을 새로 불러와 주세요." };
    case "UNKNOWN_PERMISSION":
      return { title: "알 수 없는 권한이에요", message: "화면을 새로고침한 뒤 다시 시도해 주세요." };
    case "STAFF_LIMIT_REACHED":
      return { title: "계정을 더 발급할 수 없어요", message: "학교마다 교직원 아이디는 최대 999개까지 발급해요." };
    case "INVALID_REQUEST":
      return { title: "입력값을 확인해 주세요", message: "이름, 권한, 역할이 올바른지 확인해 주세요." };
    case "AUTHENTICATION_REQUIRED":
      return { title: "로그인이 필요해요", message: "학교 관리자로 로그인한 뒤 열어 주세요." };
    case "BODY_TOO_LARGE":
      return { title: "입력이 너무 길어요", message: "설명을 줄여 주세요." };
  }
  if (error.status === 0 || error.status >= 500) {
    return { title: "서버에 연결하지 못했어요", message: "잠시 뒤 다시 시도해 주세요." };
  }
  return { title: "요청에 실패했어요", message: `서버가 오류(${error.status})를 돌려줬어요.` };
}
