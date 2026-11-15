import { connection } from "next/server";
import type { SchoolContext } from "@/lib/school/types";
import { resolveContext, SchoolError } from "./schoolMock";

const NO_STORE = { "cache-control": "no-store" };
const MAX_BODY = 16 * 1024;

type Options = { status?: number; body?: boolean };

/**
 * 학교 관리자 모의 API 공통 처리: 요청 시점에 실행(빌드 때 미리 만들지 않음), 학교 컨텍스트 해석,
 * JSON 본문 읽기(16 KiB 제한), SchoolError를 명세 스타일 `{ code }` 응답으로 바꾼다.
 */
export async function handle(
  request: Request,
  run: (ctx: SchoolContext, body: unknown) => unknown,
  { status = 200, body: wantsBody = false }: Options = {},
): Promise<Response> {
  await connection();
  try {
    const ctx = resolveContext(request.headers.get("x-preview-admin"));
    let body: unknown = null;
    if (wantsBody) {
      const text = await request.text();
      if (text.length > MAX_BODY) throw new SchoolError(413, "BODY_TOO_LARGE");
      try {
        body = JSON.parse(text);
      } catch {
        throw new SchoolError(422, "INVALID_REQUEST");
      }
    }
    const result = run(ctx, body);
    return result === undefined
      ? new Response(null, { status: 204, headers: NO_STORE })
      : Response.json(result, { status, headers: NO_STORE });
  } catch (error) {
    if (error instanceof SchoolError) {
      return Response.json({ code: error.code }, { status: error.status, headers: NO_STORE });
    }
    throw error;
  }
}
