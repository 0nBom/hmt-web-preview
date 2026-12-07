import { getMe, getOverview } from "./endpoints";
import { ApiError, get } from "./http";

/**
 * 로그인한 계정이 볼 수 있는 화면 묶음. 명세에는 "교육청 담당"·"학교 관리자"를 알려 주는 필드가 없어서
 * (/api/me의 roles는 TEACHER·SECURITY_ADMIN뿐), 각 전용 API가 응답하는지로 가린다. 200이면 그 권한이 있다.
 * `unknown`은 확인하지 못한 경우(네트워크·서버 오류 등)다. 확인된 권한은 그대로 두고, 실패한 확인은 다시 묻는다.
 * `deviceRequired`는 앱 기기 등록 전이라 권한을 아직 알 수 없는 경우다.
 */
export type Access = {
  teacher: boolean;
  schoolAdmin: boolean;
  educationAdmin: boolean;
  unknown: boolean;
  deviceRequired: boolean;
};

async function allowed<T>(request: () => Promise<T>, test: (value: T) => boolean = () => true): Promise<boolean | null | "device"> {
  try {
    return test(await request());
  } catch (e) {
    // 앱 기기 등록 전에는 모든 API가 막혀서 권한을 알 수 없다.
    if (e instanceof ApiError && e.code === "APP_DEVICE_REQUIRED") return "device";
    if (e instanceof ApiError && e.status !== 0 && e.status < 500) return false;
    return null;
  }
}

let cached: Promise<Access> | null = null;

/** 화면마다 다시 묻지 않도록 한 번만 확인해 기억한다. 로그인·로그아웃하면 `resetAccess()`로 비운다. */
export function loadAccess(): Promise<Access> {
  cached ??= (async () => {
    // 학교 관리자는 school-admin 경로만, 교육청 담당은 education-admin 경로만 쓴다.
    // 학교 관리자로 확인되면 education-admin 경로는 묻지 않고(권한 오류가 남지 않게), 아니라면 education-admin만 묻는다.
    const [me, signedIn, school] = await Promise.all([
      allowed(getMe, (me) => me.roles.includes("TEACHER")),
      allowed(getMe),
      allowed(() => getOverview()),
    ]);
    const education = school === true ? false : await allowed(() => get("/api/education-admin/overview"));
    const all = [me, signedIn, school, education];
    // 역할 없이 발급된 교직원(담임 반만 있는 계정)은 roles가 비어 있다. 로그인은 됐고 관리자도 아니면 교직원 메뉴를 보인다.
    const staff = me === true || (signedIn === true && school === false && education === false);
    const result: Access = {
      teacher: staff,
      schoolAdmin: school === true,
      educationAdmin: education === true,
      unknown: all.some((v) => v === null),
      deviceRequired: all.some((v) => v === "device"),
    };
    // 일시적인 실패는 기억하지 않아서 다음에 물을 때 다시 확인한다.
    if (result.unknown) cached = null;
    return result;
  })();
  return cached;
}

export const resetAccess = () => {
  cached = null;
};
