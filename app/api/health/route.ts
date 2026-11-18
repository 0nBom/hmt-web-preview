import { LOCAL_API_BASE } from "@/lib/roster/localApi";

/** 연결 상태 표시용. `roster_import_enabled`만 화면에서 판단한다(`ready`는 얼굴 인식 모델 상태). */
export async function GET() {
  try {
    const upstream = await fetch(`${LOCAL_API_BASE}/api/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    const data = await upstream.json().catch(() => null);
    return Response.json(
      { connected: upstream.ok, roster_import_enabled: data?.roster_import_enabled === true },
      { headers: { "cache-control": "no-store" } },
    );
  } catch {
    return Response.json({ connected: false, roster_import_enabled: false }, { status: 200 });
  }
}
