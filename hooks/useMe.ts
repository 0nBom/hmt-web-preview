"use client";

import { useQuery } from "@tanstack/react-query";
import { getMe } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/query/keys";

/** 로그인한 계정의 기본 정보. 메뉴가 화면마다 다시 마운트돼도 한 번만 읽도록 캐시를 나눠 쓴다. */
export function useMe(enabled = true) {
  return useQuery({ queryKey: queryKeys.me, queryFn: ({ signal }) => getMe(signal), enabled, staleTime: 5 * 60_000 });
}
