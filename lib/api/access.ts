import { getManagedSchools, getMyStaffAccess } from "./endpoints";
import { needsSession } from "./errors";
import { ApiError, get } from "./http";
import { getQueryClient } from "@/lib/query/client";
import { queryKeys } from "@/lib/query/keys";
import { resetMySchool } from "./mySchool";
import type { SchoolRole, StaffAccess, StudentRecordScope } from "./types";

/**
 * 로그인한 계정이 볼 수 있는 화면 묶음.
 * 학교 직원은 `GET /api/me/staff-access`의 고정 역할(일반·담임·학맞통 담당자·학교 관리자)과 열람 범위로 가린다.
 * 교육청 담당은 학교 직무가 없어서 education-admin 전용 API가 응답하는지로 가린다.
 * `unknown`은 확인하지 못한 경우(네트워크·서버 오류 등)다. 확인된 권한은 그대로 두고, 실패한 확인은 다시 묻는다.
 * `deviceRequired`는 앱 기기 등록 전이라 권한을 아직 알 수 없는 경우다.
 * `unauthenticated`는 로그인이 필요한 경우다. 로그인 화면으로 보내는 일은 HTTP 계층이 하므로, 화면은 이때 다른 곳으로 이동하지 않는다.
 */
export type Access = {
  role: SchoolRole | null;
  recordScope: StudentRecordScope;
  canWriteObservations: boolean;
  /** 사례회의 소집·일정 변경·취소·시작 권한(직무별 권한에서 학교 관리자가 정한다) */
  canConvene: boolean;
  /** 학교 관리자: 소집·회의 자료 작성·학교 설정 */
  schoolAdmin: boolean;
  educationAdmin: boolean;
  unknown: boolean;
  /** 확인에 실패한 원인: 응답을 받지 못함(network)인지 서버 오류(server)인지. 실패하지 않았으면 null */
  failure: "network" | "server" | null;
  deviceRequired: boolean;
  unauthenticated: boolean;
};

type Probe<T> = { value: T | null; state: "ok" | "denied" | "unknown" | "device" | "unauthenticated"; failure?: "network" | "server" };

async function probe<T>(request: () => Promise<T>): Promise<Probe<T>> {
  try {
    return { value: await request(), state: "ok" };
  } catch (e) {
    // 앱 기기 등록 전에는 모든 API가 막혀서 권한을 알 수 없다.
    if (needsSession(e)) return { value: null, state: "unauthenticated" };
    if (e instanceof ApiError && e.code === "APP_DEVICE_REQUIRED") return { value: null, state: "device" };
    if (e instanceof ApiError && e.status !== 0 && e.status < 500) return { value: null, state: "denied" };
    return { value: null, state: "unknown", failure: e instanceof ApiError && e.status >= 500 ? "server" : "network" };
  }
}

/** 권한을 서버에 묻는다. 결과를 캐시에 둘지는 loadAccess가 정한다. */
async function fetchAccess(): Promise<Access> {
  const staff: Probe<StaffAccess> = await probe(getMyStaffAccess);
  // 학교 역할이 확인되면 education-admin 경로는 묻지 않는다(권한 오류가 남지 않게). 아니라면 교육청 담당인지만 묻는다.
  const hasRole = staff.state === "ok" && staff.value?.school_role != null;
  let education: Probe<unknown> = hasRole ? { value: null, state: "denied" } : await probe(() => get("/api/education-admin/overview"));
  // 관할 학교가 아직 없는 교육청 담당은 요약이 오류일 수 있어서, 학교 목록이 열리는지로 한 번 더 확인한다.
  if (!hasRole && education.state !== "ok" && education.state !== "unauthenticated" && education.state !== "device") {
    const schools = await probe(getManagedSchools);
    if (schools.state === "ok") education = schools;
  }
  const all = [staff.state, education.state];
  return {
    role: staff.value?.school_role ?? null,
    recordScope: staff.value?.student_record_scope ?? "NONE",
    canWriteObservations: staff.value?.can_write_observations ?? false,
    canConvene: staff.value?.can_convene_meetings ?? false,
    schoolAdmin: staff.value?.school_role === "SCHOOL_ADMIN",
    educationAdmin: education.state === "ok",
    unknown: all.includes("unknown"),
    failure: [staff, education].find((p) => p.state === "unknown")?.failure ?? null,
    deviceRequired: all.includes("device"),
    unauthenticated: all.includes("unauthenticated"),
  };
}

/**
 * 화면마다 다시 묻지 않도록 쿼리 캐시에 한 번만 확인해 둔다(동시에 여러 곳에서 불러도 요청은 한 번).
 * 로그인·로그아웃하면 `resetAccess()`(또는 캐시 전체 비우기)로 비운다.
 */
export async function loadAccess(): Promise<Access> {
  const client = getQueryClient();
  const result = await client.fetchQuery({ queryKey: queryKeys.access, queryFn: fetchAccess, staleTime: 2 * 60_000 });
  // 일시적인 실패와 로그인 전 결과는 기억하지 않아서 다음에 물을 때 다시 확인한다.
  if (result.unknown || result.unauthenticated) client.removeQueries({ queryKey: queryKeys.access });
  return result;
}

export const resetAccess = () => {
  getQueryClient().removeQueries({ queryKey: queryKeys.access });
  resetMySchool();
};
