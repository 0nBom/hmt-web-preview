import { MAX_BODY_BYTES, MAX_FILE_BYTES } from "./localApi";
import { RosterApiError } from "./client";
import type { FieldName } from "./types";

export type DescribedError = {
  title: string;
  message: string;
  /** 미리보기를 다시 해야 하는 오류인지(입력이 바뀌었거나 충돌) */
  needsNewPreview?: boolean;
  fields?: Partial<Record<FieldName, string>>;
};

const mib = (n: number) => `${n / 1024 / 1024} MiB`;

const FIELDS: FieldName[] = ["school_id", "year", "pdf", "xlsx", "review_id"];

/** 422의 detail이 필드 오류 배열이면 필드별 메시지로 바꾼다. */
function fieldErrors(detail: RosterApiError["detail"]): DescribedError["fields"] {
  if (!Array.isArray(detail)) return undefined;
  const result: DescribedError["fields"] = {};
  for (const item of detail) {
    const field = item.loc?.find((part): part is FieldName => FIELDS.includes(part as FieldName));
    if (field) result[field] = item.msg ?? "값을 확인해 주세요.";
  }
  return Object.keys(result).length ? result : undefined;
}

export function describeError(error: unknown): DescribedError {
  if (!(error instanceof RosterApiError)) {
    return { title: "요청에 실패했어요", message: error instanceof Error ? error.message : "알 수 없는 오류예요." };
  }
  const { status, detail } = error;
  switch (true) {
    case status === 409:
      return {
        title: "등록할 수 없어요",
        message: `${error.message} 입력이 바뀌었거나 기존 명렬과 충돌했을 수 있어요. 파일을 확인하고 다시 미리보기 해 주세요.`,
        needsNewPreview: true,
      };
    case status === 422: {
      const fields = fieldErrors(detail);
      return {
        title: "파일이나 입력값을 확인해 주세요",
        message: fields ? "입력값이 올바르지 않아요. 표시된 항목을 고쳐 주세요." : error.message,
        fields,
      };
    }
    case status === 413:
      return {
        title: "파일이 너무 커요",
        message: `파일은 하나당 ${mib(MAX_FILE_BYTES)}, 전체 ${mib(MAX_BODY_BYTES)}까지 올릴 수 있어요.`,
      };
    case status === 403:
      return {
        title: "업로드 출처가 맞지 않아요",
        message: "로컬 API는 같은 컴퓨터의 프록시를 통한 업로드만 받아요. 프록시 설정(Origin·Host)을 확인해 주세요.",
      };
    case status === 411:
      return {
        title: "본문 길이를 확인할 수 없어요",
        message: "업로드 요청에 Content-Length가 없어요. 프록시 설정을 확인해 주세요.",
      };
    case status === 0 || status === 502 || status >= 500:
      return {
        title: "로컬 서버에 연결하지 못했어요",
        message: "로컬 명렬표 서버(127.0.0.1:8766)와 프록시 연결을 확인한 뒤 다시 시도해 주세요. 선택한 파일은 그대로 있어요.",
      };
    default:
      return { title: "요청에 실패했어요", message: error.message };
  }
}
