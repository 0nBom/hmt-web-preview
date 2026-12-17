import { getQueryClient } from "@/lib/query/client";
import { queryKeys } from "@/lib/query/keys";
import { getMe, getOverview } from "./endpoints";

export type MySchool = { school_id: string; name: string | null };

/** 로그인한 계정의 학교. 학교 관리자는 이름도 알 수 있다(개요 API). 실패하면 null이고 다음에 다시 묻는다. */
export async function loadMySchool(schoolAdmin: boolean): Promise<MySchool | null> {
  const client = getQueryClient();
  const school = await client.fetchQuery({
    queryKey: queryKeys.mySchool(schoolAdmin),
    staleTime: Infinity,
    queryFn: async (): Promise<MySchool | null> => {
      try {
        if (schoolAdmin) {
          const o = await getOverview();
          return { school_id: o.school.school_id, name: o.school.name };
        }
        const me = await getMe();
        return { school_id: me.school_id, name: null };
      } catch {
        return null;
      }
    },
  });
  // 실패(null)는 기억하지 않아서 다음에 물을 때 다시 확인한다.
  if (school === null) client.removeQueries({ queryKey: queryKeys.mySchool(schoolAdmin) });
  return school;
}

export const resetMySchool = () => {
  getQueryClient().removeQueries({ queryKey: queryKeys.mySchoolAll });
};
