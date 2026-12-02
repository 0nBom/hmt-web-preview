import { describeError as describeApiError, type DescribedError } from "@/lib/api/errors";

export type { DescribedError };

/** 교직원 계정·역할 화면의 오류 문구. 여기 없는 코드는 서버가 준 message를 그대로 보여 준다. */
const SCHOOL_ERRORS: Record<string, DescribedError> = {
  ROLE_NOT_FOUND: {
    title: "역할을 찾을 수 없어요",
    message: "다른 곳에서 바뀌었을 수 있어요. 목록을 새로 불러온 뒤 다시 골라 주세요.",
  },
  RECORD_CHANGED: {
    title: "다른 곳에서 먼저 바뀌었어요",
    message: "역할이나 계정이 방금 바뀌었어요. 화면을 새로 불러온 뒤 다시 시도해 주세요.",
  },
  INVALID_REQUEST: { title: "입력값을 확인해 주세요", message: "이름, 권한, 역할이 올바른지 확인해 주세요." },
};

export const describeError = (error: unknown): DescribedError => describeApiError(error, SCHOOL_ERRORS);
