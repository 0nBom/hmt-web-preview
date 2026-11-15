import { deleteRole, updateRole } from "@/lib/server/schoolMock";
import { handle } from "@/lib/server/schoolRoute";

/** PUT /api/school/roles/{id} — 이름·설명·권한 수정. */
export async function PUT(request: Request, ctx: RouteContext<"/api/school/roles/[id]">) {
  const { id } = await ctx.params;
  return handle(request, (school, body) => updateRole(school.school.code, id, body), { body: true });
}

/** DELETE /api/school/roles/{id} — 역할 삭제. 교직원에게 지정돼 있으면 409 ROLE_IN_USE. */
export async function DELETE(request: Request, ctx: RouteContext<"/api/school/roles/[id]">) {
  const { id } = await ctx.params;
  return handle(request, (school) => deleteRole(school.school.code, id));
}
