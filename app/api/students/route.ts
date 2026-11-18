import { forward } from "@/lib/cloud/proxy";

/** GET /api/students — 내 담당 학생 목록(클라우드 OpenAPI GetAssignedStudents). */
export async function GET(request: Request) {
  return forward(request, "/api/students");
}
