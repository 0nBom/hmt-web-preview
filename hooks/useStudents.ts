"use client";

import { useQuery } from "@tanstack/react-query";
import { getStudents } from "@/lib/api/endpoints";
import type { StudentListScope } from "@/lib/api/types";
import { queryKeys } from "@/lib/query/keys";

/**
 * 담당 학생 목록. 학생 이름·참조 번호는 쿼리 캐시(메모리)에만 두고 storage에 저장하지 않는다.
 * 세션이 없으면(error가 needsSession) HTTP 계층이 로그인 화면으로 보낸다.
 */
export function useStudents(scope: StudentListScope = "records") {
  return useQuery({
    queryKey: queryKeys.students.list(scope),
    queryFn: ({ signal }) => getStudents(scope, signal),
  });
}
