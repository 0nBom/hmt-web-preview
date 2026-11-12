import { forward } from "@/lib/cloud/proxy";

/** POST /api/dev/session — 개발 전용 가짜 세션 생성(로컬 백엔드 HMT_LOCAL_DEV_SESSION=1 필요). */
export async function POST(request: Request) {
  const body = await request.text();
  if (body.length > 1024) return Response.json({ code: "BODY_TOO_LARGE" }, { status: 413 });
  return forward(request, "/api/dev/session", { method: "POST", body });
}
