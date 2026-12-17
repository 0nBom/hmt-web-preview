"use client";

import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getMeetingPolicy, saveMeetingPolicy } from "@/lib/api/endpoints";
import { describeError } from "@/lib/api/errors";
import type { MeetingPolicy } from "@/lib/api/types";
import { queryKeys } from "@/lib/query/keys";

const describeSettingsError = (e: unknown) =>
  describeError(e, {
    INVALID_REQUEST: { title: "입력값을 확인해 주세요", message: "날짜가 올바른지(2월 29일은 안 돼요), 졸업 기준은 월·일을 함께 입력했는지 확인해 주세요." },
  });

/** 학교 관리자의 회의 설정: 학년도·졸업 기준·워터마크 정책. */
export function useMeetingSettings() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: queryKeys.meetingPolicy,
    queryFn: ({ signal }) => getMeetingPolicy(signal),
  });
  const mutation = useMutation({
    mutationFn: (input: Omit<MeetingPolicy, "version">) => {
      const policy = client.getQueryData<MeetingPolicy>(queryKeys.meetingPolicy);
      if (!policy) throw new Error("meeting policy not loaded");
      return saveMeetingPolicy({ ...input, version: policy.version });
    },
    onSuccess: (next) => client.setQueryData(queryKeys.meetingPolicy, next),
  });
  const saveError = useMemo(() => (mutation.error ? describeSettingsError(mutation.error) : null), [mutation.error]);

  return {
    query,
    /** 조회 실패 문구(회의 설정 전용 메시지 포함) */
    loadError: useMemo(() => (query.error ? describeSettingsError(query.error) : null), [query.error]),
    busy: mutation.isPending,
    saveError,
    savedKey: mutation.isSuccess ? "policy" : null,
    savePolicy: async (input: Omit<MeetingPolicy, "version">): Promise<boolean> => {
      if (mutation.isPending || !query.data) return false;
      try {
        await mutation.mutateAsync(input);
        return true;
      } catch {
        return false;
      }
    },
  };
}
