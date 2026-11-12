import { forward } from "@/lib/cloud/proxy";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * GET /api/students/{id}/photo — 학생 사진(JPEG). 클라우드 명세에는 없는 개발용 경로라서
 * 로컬 백엔드(HMT_LOCAL_DEV_SESSION=1)에서만 응답한다. 세션 쿠키로 범위를 확인하고 항상 no-store다.
 */
export async function GET(request: Request, ctx: RouteContext<"/api/students/[id]/photo">) {
  const { id } = await ctx.params;
  if (!UUID.test(id)) return Response.json({ code: "INVALID_REQUEST" }, { status: 422 });
  return forward(request, `/api/students/${id}/photo`);
}
