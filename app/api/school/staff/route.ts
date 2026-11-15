import { issueStaff, listStaff } from "@/lib/server/schoolMock";
import { handle } from "@/lib/server/schoolRoute";

/** GET /api/school/staff — 교직원 계정 목록. 활성화 코드는 포함하지 않는다. */
export async function GET(request: Request) {
  return handle(request, (ctx) => listStaff(ctx.school.code));
}

/** POST /api/school/staff — `{ name, role_ids }`로 교직원 계정을 발급한다. 아이디는 서버가 만든다. */
export async function POST(request: Request) {
  return handle(request, (ctx, body) => issueStaff(ctx, body), { status: 201, body: true });
}
