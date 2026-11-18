/**
 * 로컬 명렬표 API(hmt-local) 주소. 브라우저가 아니라 Next 서버(프록시)만 쓴다.
 * 로컬 API는 loopback 전용이라 기본값은 같은 컴퓨터의 127.0.0.1:8766이다.
 */
export const LOCAL_API_BASE = process.env.HMT_LOCAL_API_URL ?? "http://127.0.0.1:8766";

/** 업로드 한도: 파일당 16 MiB, multipart 본문 전체 34 MiB (백엔드와 같은 값). */
export const MAX_FILE_BYTES = 16 * 1024 * 1024;
export const MAX_BODY_BYTES = 34 * 1024 * 1024;
