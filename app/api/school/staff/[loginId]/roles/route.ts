import { setStaffRoles } from "@/lib/server/schoolMock";
import { handle } from "@/lib/server/schoolRoute";

/** PUT /api/school/staff/{loginId}/roles — 계정에 지정된 역할을 `{ role_ids }`로 바꾼다. */
export async function PUT(request: Request, ctx: RouteContext<"/api/school/staff/[loginId]/roles">) {
  const { loginId } = await ctx.params;
  return handle(request, (school, body) => setStaffRoles(school.school.code, loginId, body), { body: true });
}
