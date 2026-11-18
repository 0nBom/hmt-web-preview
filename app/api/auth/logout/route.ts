import { forward } from "@/lib/cloud/proxy";

/** POST /api/auth/logout — 세션 종료와 쿠키 삭제. */
export async function POST(request: Request) {
  return forward(request, "/api/auth/logout", { method: "POST", body: "{}" });
}
