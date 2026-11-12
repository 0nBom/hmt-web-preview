import { LOCAL_API_BASE, MAX_BODY_BYTES } from "@/lib/roster/localApi";

const ACTIONS = new Set(["preview", "commit"]);

/**
 * 브라우저 → Next → 로컬 API 프록시.
 * 로컬 API는 `Origin`이 `Host`와 다르면 업로드를 거절(403)하고 `Content-Length`를 요구(411)한다.
 * 그래서 rewrites 대신 본문을 그대로 다시 보내되 Origin은 붙이지 않고, Host는 로컬 API 주소로 맞춘다.
 * multipart 본문과 boundary(`content-type`)는 바꾸지 않는다. 파일은 이 서버 메모리에서만 거치고 저장하지 않는다.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/roster/imports/[action]">) {
  const { action } = await ctx.params;
  if (!ACTIONS.has(action)) {
    return Response.json({ detail: "알 수 없는 요청이에요." }, { status: 404 });
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.startsWith("multipart/form-data")) {
    return Response.json({ detail: "multipart/form-data로 보내 주세요." }, { status: 415 });
  }

  const declared = Number(request.headers.get("content-length") ?? "");
  if (!Number.isFinite(declared) || declared <= 0) {
    return Response.json({ detail: "Content-Length가 필요합니다." }, { status: 411 });
  }
  if (declared > MAX_BODY_BYTES) {
    return Response.json({ detail: "업로드 크기 한도를 초과했습니다." }, { status: 413 });
  }

  // 본문을 한 번에 받으면 undici가 정확한 Content-Length를 붙인다. (최대 34 MiB)
  const body = await request.arrayBuffer();
  if (body.byteLength > MAX_BODY_BYTES) {
    return Response.json({ detail: "업로드 크기 한도를 초과했습니다." }, { status: 413 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${LOCAL_API_BASE}/api/roster/imports/${action}`, {
      method: "POST",
      headers: { "content-type": contentType },
      body,
      cache: "no-store",
    });
  } catch {
    return Response.json(
      { detail: "로컬 명렬표 서버에 연결하지 못했어요. 서버가 켜져 있는지 확인해 주세요." },
      { status: 502 },
    );
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      "content-type": upstream.headers.get("content-type") ?? "application/json",
      "cache-control": "no-store",
    },
  });
}
