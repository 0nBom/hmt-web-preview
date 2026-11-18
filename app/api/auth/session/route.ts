import { forward } from "@/lib/cloud/proxy";

/** GET /api/auth/session — 현재 세션 상태. */
export async function GET(request: Request) {
  return forward(request, "/api/auth/session");
}
