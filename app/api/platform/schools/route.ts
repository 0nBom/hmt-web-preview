import { connection } from "next/server";
import { listSchools } from "@/lib/server/platformMock";

/** GET /api/platform/schools — 발급 대상 학교(이름·영문 코드·발급 수·다음 아이디). 개발용 모의 서버. */
export async function GET() {
  await connection(); // 요청 시점의 메모리 상태를 읽으므로 빌드 때 미리 만들지 않는다.
  return Response.json(listSchools(), { headers: { "cache-control": "no-store" } });
}
