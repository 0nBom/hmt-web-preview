import { createRole, listRoles } from "@/lib/server/schoolMock";
import { handle } from "@/lib/server/schoolRoute";

/** GET /api/school/roles — 학교의 역할 목록. 학교 관리자 계정이 아니라 학교 단위라서 같은 학교면 같은 목록이다. */
export async function GET(request: Request) {
  return handle(request, (ctx) => listRoles(ctx.school.code));
}

/** POST /api/school/roles — 역할 만들기. `{ template_key }`면 기본 역할 템플릿에서 가져온다. */
export async function POST(request: Request) {
  return handle(request, (ctx, body) => createRole(ctx.school.code, body), { status: 201, body: true });
}
