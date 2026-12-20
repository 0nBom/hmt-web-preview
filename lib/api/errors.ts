import { ApiError } from "./http";

export type DescribedError = { title: string; message: string; needsSession?: boolean };

/** 명세의 오류 코드·상태를 화면 문구로 바꾼다. 화면별 코드는 `extra`로 먼저 매칭한다. */
function describeCore(error: unknown, extra: Record<string, DescribedError>): DescribedError {
  if (!(error instanceof ApiError)) {
    return { title: "요청에 실패했어요", message: "알 수 없는 오류예요. 다시 시도해 주세요." };
  }
  if (error.code && extra[error.code]) return extra[error.code];
  switch (error.code) {
    case "FRESH_MFA_REQUIRED":
      return { title: "패스키로 다시 확인해 주세요", message: "중요한 작업이라 방금 전에 본인 확인을 한 번 더 해야 해요." };
    case "DEVICE_PROOF_REQUIRED":
      return { title: "앱 기기 확인이 필요해요", message: "등록된 모바일 앱에서 기기 확인을 마친 로그인으로만 할 수 있는 작업이에요." };
    case "LOGIN_ID_UNAVAILABLE":
      return { title: "이미 쓰고 있는 아이디예요", message: "다른 아이디로 발급해 주세요." };
    case "IDENTITY_ALREADY_ASSIGNED":
      return { title: "이미 계정이 있는 교직원이에요", message: "같은 교직원에게는 계정을 한 번만 발급할 수 있어요." };
    case "CLASS_ALREADY_ASSIGNED":
      return { title: "이미 담임이 정해진 학급이에요", message: "다른 학년·반을 고르거나 기존 담임을 먼저 정리해 주세요." };
    case "FORBIDDEN":
      return { title: "권한이 없어요", message: "이 작업을 할 수 있는 권한이 계정에 없어요. 학교 관리자에게 권한을 요청해 주세요." };
    case "RECORD_CHANGED":
      return { title: "다른 곳에서 먼저 바뀌었어요", message: "화면을 새로 불러온 뒤 다시 시도해 주세요." };
    case "IDEMPOTENCY_CONFLICT":
      return { title: "같은 요청이 이미 처리됐어요", message: "내용을 바꿨다면 화면을 새로 열어 다시 시도해 주세요." };
    case "INVALID_LOGIN":
      return { title: "아이디나 비밀번호가 맞지 않아요", message: "다시 확인한 뒤 입력해 주세요." };
    case "CSRF_REJECTED":
      return { title: "요청이 거부됐어요", message: "화면을 새로고침한 뒤 다시 시도해 주세요. 주소는 반드시 http://localhost:3000이어야 해요." };
    case "CAMPUS_NETWORK_REQUIRED":
      return { title: "학교망에서만 쓸 수 있어요", message: "학교 네트워크에 연결한 뒤 다시 시도해 주세요." };
    case "APP_DEVICE_REQUIRED":
      return {
        title: "앱 기기 등록이 필요해요",
        message: "이 계정은 모바일 앱에서 기기를 먼저 등록해야 데이터를 볼 수 있어요. 웹에서는 등록할 수 없어요. 앱에서 등록을 마친 뒤 다시 열어 주세요.",
      };
    case "INVALID_APP_HANDOFF":
      return { title: "QR을 사용할 수 없어요", message: "만료됐거나 이미 사용한 QR이에요. 새 QR을 만들어 주세요." };
    case "APP_DEVICE_ALREADY_REGISTERED":
      return { title: "다른 휴대폰이 이미 등록돼 있어요", message: "기존 휴대폰에서 열거나 웹의 앱 연결 화면에서 내 기기를 초기화해 주세요." };
    case "DEVICE_REGISTRATION_REQUIRED":
      return { title: "기기 등록이 필요해요", message: "앱에서 기기를 먼저 등록해 주세요." };
    case "INVALID_ACTIVATION":
      return { title: "활성화 코드를 확인해 주세요", message: "아이디나 코드가 맞지 않거나 이미 쓴 코드예요. 학교 관리자에게 재발급을 요청해 주세요." };
    case "TEMP_PASSWORD_INVALID":
      return { title: "임시 비밀번호를 확인해 주세요", message: "임시 비밀번호가 맞지 않거나 30분이 지나 만료됐어요. 학교 관리자에게 임시 비밀번호를 다시 발급해 달라고 요청해 주세요." };
    case "PASSWORD_POLICY":
      return { title: "비밀번호 규칙에 맞지 않아요", message: "10~128자로 정해 주세요. 흔하거나 유출된 비밀번호는 쓸 수 없어요." };
    case "INVALID_CEREMONY":
    case "INVALID_CREDENTIAL":
      return { title: "패스키 확인에 실패했어요", message: "처음부터 다시 시도해 주세요." };
    case "SESSION_CHANGED":
      return { title: "로그인 상태가 바뀌었어요", message: "처음부터 다시 로그인해 주세요." };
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
      return { title: "서버에 연결하지 못했어요", message: error.serverMessage ?? "네트워크를 확인한 뒤 다시 시도해 주세요." };
    case 401:
      return { title: "로그인이 필요해요", message: error.serverMessage ?? "세션이 없거나 만료됐어요.", needsSession: true };
    case 403:
      return { title: "권한이 없어요", message: error.serverMessage ?? "이 작업을 할 수 있는 계정으로 로그인해 주세요." };
    case 404:
      return { title: "대상을 찾을 수 없어요", message: error.serverMessage ?? "목록을 새로 불러온 뒤 다시 시도해 주세요." };
    case 409:
      return { title: "지금은 할 수 없어요", message: error.serverMessage ?? "상태가 바뀌었을 수 있어요. 새로고침한 뒤 다시 시도해 주세요." };
    case 422:
      return { title: "입력값을 확인해 주세요", message: error.serverMessage ?? "요청 형식이 올바르지 않아요." };
    case 429:
      return { title: "요청이 너무 많아요", message: error.serverMessage ?? "잠시 기다린 뒤 다시 시도해 주세요." };
  }
  if (error.status >= 500) {
    return { title: "서버가 응답하지 않아요", message: error.serverMessage ?? "잠시 뒤 다시 시도해 주세요." };
  }
  return { title: "요청에 실패했어요", message: error.serverMessage ?? `서버가 오류(${error.status})를 돌려줬어요.` };
}

/**
 * 오류를 화면 문구로 바꾼다. 우리가 문구를 정해 둔 코드는 그 문구를, 모르는 상태에서는 서버가 보낸 message를 쓰고,
 * 입력 필드별 오류(errors)가 있으면 "필드: 이유" 줄로 덧붙인다.
 */
export function describeError(error: unknown, extra: Record<string, DescribedError> = {}): DescribedError {
  const base = describeCore(error, extra);
  if (!(error instanceof ApiError) || error.details.length === 0) return base;
  const lines = error.details.map((d) => (d.field ? `${d.field}: ${d.message}` : d.message));
  return { ...base, message: `${base.message}\n${lines.join("\n")}` };
}

export const needsSession = (error: unknown) => error instanceof ApiError && describeError(error).needsSession === true;
