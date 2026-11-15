import { handle } from "@/lib/server/schoolRoute";

/** GET /api/school/me — 지금 로그인한 학교 관리자와 학교. (개발용 모의) */
export async function GET(request: Request) {
  return handle(request, (ctx) => ctx);
}
