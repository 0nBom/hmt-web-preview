import { connection } from "next/server";
import { issueAccount, listAccounts, PlatformError } from "@/lib/server/platformMock";

const NO_STORE = { "cache-control": "no-store" };

/** GET /api/platform/school-admins — 발급 내역. 활성화 코드는 포함하지 않는다. */
export async function GET() {
  await connection();
  return Response.json(listAccounts(), { headers: NO_STORE });
}

/** POST /api/platform/school-admins — `{ school_code }`만 받아 학교 관리자 계정을 발급한다. */
export async function POST(request: Request) {
  await connection();
  const body: unknown = await request.json().catch(() => null);
  const schoolCode =
    typeof body === "object" && body !== null && "school_code" in body ? (body as { school_code: unknown }).school_code : null;
  if (typeof schoolCode !== "string" || schoolCode.length === 0 || schoolCode.length > 64) {
    return Response.json({ code: "INVALID_REQUEST" }, { status: 422, headers: NO_STORE });
  }
  try {
    return Response.json(issueAccount(schoolCode), { status: 201, headers: NO_STORE });
  } catch (error) {
    if (error instanceof PlatformError) {
      return Response.json({ code: error.code }, { status: error.status, headers: NO_STORE });
    }
    throw error;
  }
}
