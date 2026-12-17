"use client";

import { useQuery } from "@tanstack/react-query";
import { getObservationForm } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/query/keys";

/** 관찰 입력 양식(영역·항목·강점·강도·장소). 화면마다 같은 캐시를 나눠 쓰고, 거의 바뀌지 않아 오래 신선하게 둔다. */
export function useObservationForm() {
  return useQuery({
    queryKey: queryKeys.observationForm,
    queryFn: ({ signal }) => getObservationForm(signal),
    staleTime: 10 * 60_000,
  });
}
