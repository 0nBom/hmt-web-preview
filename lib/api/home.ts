import { loadAccess, type Access } from "./access";
import { getManagedSchools } from "./endpoints";

/** 교육청 담당(학교 직무 없음). 학교 화면은 열 수 없고 `/platform` 아래만 쓴다. */
const isEducationOnly = (a: Access) => a.educationAdmin && !a.schoolAdmin && a.role === null;

/** 계정이 로그인 뒤 처음 가야 할 화면. 학생 기록을 볼 수 없는 일반 교직원은 관찰 기록하기, 확인하지 못하면 학생 명단이다. */
export async function homePathFor(a: Access): Promise<string> {
  if (a.schoolAdmin) return "/school/stats";
  if (a.educationAdmin) {
    // 관할 학교가 없으면 계정 화면에 할 일이 없어서 학교 추가로 보낸다. 확인하지 못하면 계정 화면으로 간다.
    const none = await getManagedSchools().then((r) => r.schools.length === 0, () => false);
    return none ? "/platform/schools" : "/platform/admin-accounts";
  }
  return a.role !== null && a.recordScope === "NONE" ? "/record" : "/students";
}

/** 로그인 전에 보던 화면으로 돌아가도 되는지. 계정 종류에 맞지 않는 화면이면 false다. */
export function canVisit(path: string, a: Access): boolean {
  const area = path.split(/[?#]/)[0];
  if (area.startsWith("/platform")) return a.educationAdmin;
  if (isEducationOnly(a)) return false;
  // 소집 권한을 위임받은 교직원은 기존 회의(목록·상세·진행)만 열 수 있다.
  if (area.startsWith("/school/meetings")) return a.schoolAdmin || a.canConvene;
  if (area.startsWith("/school/")) return a.schoolAdmin;
  return true;
}

/** 로그인 직후 이동할 곳: 보던 화면이 계정에 맞으면 그곳, 아니면 계정에 맞는 첫 화면. */
export async function destinationAfterLogin(next: string): Promise<string> {
  const a = await loadAccess();
  if (a.unauthenticated) return next;
  if (next !== "/" && !a.unknown && canVisit(next, a)) return next;
  return a.unknown && next !== "/" ? next : homePathFor(a);
}
