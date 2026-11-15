import { buildObservationStats } from "@/lib/server/statsMock";
import { handle } from "@/lib/server/schoolRoute";

/** GET /api/school/stats — 로그인한 학교 관리자 학교의 관찰 통계(집계값). (개발용 모의) */
export async function GET(request: Request) {
  return handle(request, (ctx) => buildObservationStats(ctx.school.code));
}
