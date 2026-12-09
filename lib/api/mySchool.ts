import { getMe, getOverview } from "./endpoints";

export type MySchool = { school_id: string; name: string | null };

let cached: Promise<MySchool | null> | null = null;

/** 로그인한 계정의 학교. 학교 관리자는 이름도 알 수 있다(개요 API). 실패하면 null이고 다음에 다시 묻는다. */
export function loadMySchool(schoolAdmin: boolean): Promise<MySchool | null> {
  cached ??= (async () => {
    try {
      if (schoolAdmin) {
        const o = await getOverview();
        return { school_id: o.school.school_id, name: o.school.name };
      }
      const me = await getMe();
      return { school_id: me.school_id, name: null };
    } catch {
      cached = null;
      return null;
    }
  })();
  return cached;
}

export const resetMySchool = () => {
  cached = null;
};
