"use client";

import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getRolePolicies, saveRolePolicy } from "@/lib/api/endpoints";
import { resetAccess } from "@/lib/api/access";
import { describeError } from "@/lib/api/errors";
import type { RolePolicy, RolePolicyInput, SchoolRole } from "@/lib/api/types";
import { queryKeys } from "@/lib/query/keys";

/** 직무 구분별 권한 정책 조회·저장. 저장은 한 직무씩, 읽은 version과 함께 보낸다. */
export function useRolePolicies() {
  const client = useQueryClient();
  const query = useQuery({
    queryKey: queryKeys.rolePolicies,
    queryFn: ({ signal }) => getRolePolicies(signal),
  });
  const mutation = useMutation({
    mutationFn: ({ role, input }: { role: SchoolRole; input: RolePolicyInput }) => saveRolePolicy(role, input),
    onSuccess: (next) => {
      client.setQueryData<RolePolicy[]>(queryKeys.rolePolicies, (list) => list?.map((p) => (p.school_role === next.school_role ? next : p)));
      // 내 권한도 바뀔 수 있어서 메뉴가 다시 확인하게 한다.
      resetAccess();
    },
  });
  const error = useMemo(
    () => (mutation.error ? { role: mutation.variables.role, error: describeError(mutation.error) } : null),
    [mutation.error, mutation.variables],
  );

  return {
    query,
    policies: query.data ?? [],
    busyRole: mutation.isPending ? mutation.variables.role : null,
    savedRole: mutation.isSuccess ? mutation.variables.role : null,
    /** 저장 실패(어느 직무인지 함께) */
    error,
    save: (role: SchoolRole, input: RolePolicyInput) => {
      if (!mutation.isPending) mutation.mutate({ role, input });
    },
  };
}
