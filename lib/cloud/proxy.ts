import { LOCAL_API_BASE } from "@/lib/roster/localApi";

/**
 * 브라우저 → Next → 로컬 API(클라우드 명세 흉내) 전달.
 * 세션 쿠키(`hmt_dev_session`)는 HttpOnly라서 브라우저 JS가 읽지 못한다. 그래서 Cookie 헤더를 그대로
 * 넘기고, 응답의 Set-Cookie를 그대로 돌려줘 브라우저가 쿠키를 관리하게 한다.
 * Origin은 붙이지 않는다(로컬 API가 Host와 비교하는 업로드 검사와 같은 이유).
 */
export async function forward(
  request: Request,
  path: string,
  init: { method: "GET" | "POST"; body?: string } = { method: "GET" },
): Promise<Response> {
  const headers = new Headers();
  const cookie = request.headers.get("cookie");
  if (cookie) headers.set("cookie", cookie);
  if (init.body !== undefined) headers.set("content-type", "application/json");

  let upstream: Response;
  try {
    upstream = await fetch(`${LOCAL_API_BASE}${path}`, {
      method: init.method,
      headers,
      body: init.body,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return Response.json({ code: "UPSTREAM_UNAVAILABLE" }, { status: 502 });
  }

  const response = new Response(upstream.body, {
    status: upstream.status,
    headers: {
      "content-type": upstream.headers.get("content-type") ?? "application/json",
      "cache-control": "no-store",
    },
  });
  for (const setCookie of upstream.headers.getSetCookie()) {
    response.headers.append("set-cookie", setCookie);
  }
  return response;
}
