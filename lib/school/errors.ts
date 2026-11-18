import { describeError as describeApiError, type DescribedError } from "@/lib/api/errors";

export type { DescribedError };

/** 역할(화면 전용)과 교직원 계정 화면의 오류 문구. 나머지는 공통 API 오류 문구를 쓴다. */
const SCHOOL_ERRORS: Record<string, DescribedError> = {
  ROLE_IN_USE: {
    title: "지정된 역할은 삭제할 수 없어요",
    message: "이 역할을 쓰는 교직원 계정이 있어요. 먼저 계정에서 이 역할을 빼 주세요.",
  },
  ROLE_NAME_TAKEN: { title: "같은 이름의 역할이 있어요", message: "다른 이름을 써 주세요." },
  ROLE_LIMIT_REACHED: { title: "역할을 더 만들 수 없어요", message: "학교마다 역할은 최대 50개까지 만들 수 있어요." },
  TEMPLATE_ALREADY_ADDED: { title: "이미 있는 기본 역할이에요", message: "목록을 새로 불러온 뒤 확인해 주세요." },
  ROLE_NOT_FOUND: {
    title: "역할을 찾을 수 없어요",
    message: "다른 곳에서 삭제됐을 수 있어요. 목록을 새로 불러온 뒤 다시 골라 주세요.",
  },
  UNKNOWN_PERMISSION: { title: "알 수 없는 권한이에요", message: "화면을 새로고침한 뒤 다시 시도해 주세요." },
  INVALID_REQUEST: { title: "입력값을 확인해 주세요", message: "이름, 권한, 역할이 올바른지 확인해 주세요." },
};

export const describeError = (error: unknown): DescribedError => describeApiError(error, SCHOOL_ERRORS);
