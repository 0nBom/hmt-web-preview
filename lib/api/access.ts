import { getMe, getOverview } from "./endpoints";
import { ApiError, get } from "./http";

/**
 * 로그인한 계정이 볼 수 있는 화면 묶음. 명세에는 "교육청 담당"·"학교 관리자"를 알려 주는 필드가 없어서
 * (/api/me의 roles는 TEACHER·SECURITY_ADMIN뿐), 각 전용 API가 응답하는지로 가린다. 200이면 그 권한이 있다.
 * `unknown`은 확인하지 못한 경우(네트워크 오류 등)이고, 화면은 모든 메뉴를 보여 준다.
 */
export type Access = {
  teacher: boolean;
  schoolAdmin: boolean;
  educationAdmin: boolean;
  unknown: boolean;
};

async function allowed<T>(request: () => Promise<T>, test: (value: T) => boolean = () => true): Promise<boolean | null> {
  try {
    return test(await request());
  } catch (e) {
    // 앱 기기 등록 전에는 모든 API가 막혀서 권한을 알 수 없다(unknown).
    if (e instanceof ApiError && e.status !== 0 && e.status < 500 && e.code !== "APP_DEVICE_REQUIRED") return false;
    return null;
  }
}

let cached: Promise<Access> | null = null;

/** 화면마다 다시 묻지 않도록 한 번만 확인해 기억한다. 로그인·로그아웃하면 `resetAccess()`로 비운다. */
export function loadAccess(): Promise<Access> {
  cached ??= (async () => {
    const [me, school, education] = await Promise.all([
      allowed(getMe, (me) => me.roles.includes("TEACHER")),
      allowed(() => getOverview()),
      allowed(() => get("/api/education-admin/overview")),
    ]);
    // 교사 여부는 /api/me의 roles로 본다. 확인 못 한 값(null)이 하나라도 있으면 unknown.
    return {
      teacher: me === true,
      schoolAdmin: school === true,
      educationAdmin: education === true,
      unknown: [me, school, education].some((v) => v === null),
    };
  })();
  return cached;
}

export const resetAccess = () => {
  cached = null;
};
