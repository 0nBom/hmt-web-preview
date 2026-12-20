"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { addSchool, excludeManagedSchool, getEducationOverview, getManagedSchools, getPasskeyOptions, searchNeisSchools, verifyPasskey } from "@/lib/api/endpoints";
import { describeError as describeApiError, type DescribedError } from "@/lib/api/errors";
import { ApiError } from "@/lib/api/http";
import { authenticate, describeWebAuthnError, passkeySupported } from "@/lib/api/webauthn";
import type { AddedSchool, NeisSchool } from "@/lib/api/types";
import { queryKeys } from "@/lib/query/keys";

const NO_SCHOOLS: never[] = [];

const describeError = (e: unknown) =>
  describeApiError(e, {
    NOT_FOUND: { title: "담당 교육청 소속 학교가 아니에요", message: "검색 결과를 새로 불러온 뒤 다시 시도해 주세요." },
    SCHOOL_ALREADY_REGISTERED: { title: "이미 등록된 학교예요", message: "이미 등록된 학교입니다." },
    UNSUPPORTED_SCHOOL_KIND: { title: "등록할 수 없는 학교예요", message: "초·중·고등학교만 등록할 수 있습니다." },
    SCHOOL_REGISTRY_UNAVAILABLE: { title: "학교 정보를 조회할 수 없어요", message: "현재 학교 정보를 조회할 수 없습니다. 잠시 후 다시 시도해 주세요." },
    INVALID_REQUEST: { title: "검색어를 확인해 주세요", message: "학교 이름은 공백을 빼고 2자 이상 입력해 주세요." },
    FORBIDDEN: { title: "권한이 없어요", message: "담당 시도교육청이 배정되지 않은 계정이에요. 플랫폼 관리자에게 문의해 주세요." },
  });

/** 교육청 담당의 학교 추가: 담당 교육청 확인 → NEIS 검색 → 추가(패스키 재확인 필요). */
export function useSchoolRegistry() {
  const client = useQueryClient();
  const overview = useQuery({ queryKey: queryKeys.educationOverview, queryFn: ({ signal }) => getEducationOverview(signal) });
  const managed = useQuery({ queryKey: queryKeys.managedSchools, queryFn: ({ signal }) => getManagedSchools(signal), select: (r) => r.schools });
  const [results, setResults] = useState<NeisSchool[] | null>(null);
  const [searchedName, setSearchedName] = useState("");
  const [searching, setSearching] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);
  const [error, setError] = useState<DescribedError | null>(null);
  const [added, setAdded] = useState<AddedSchool | null>(null);
  /** 방금 FRESH_MFA_REQUIRED로 멈춘 학교(NEIS 코드). 패스키로 확인하면 같은 학교를 다시 추가한다. */
  const [pending, setPending] = useState<string | null>(null);
  const [reauthBusy, setReauthBusy] = useState(false);
  const searchSeq = useRef(0);
  /** 관할 제외 중인 학교와, 본인 확인(패스키)이 필요해 멈춘 학교 */
  const [excluding, setExcluding] = useState<string | null>(null);
  const [pendingExclude, setPendingExclude] = useState<{ id: string; name: string } | null>(null);
  const [excludedName, setExcludedName] = useState<string | null>(null);

  const search = useCallback(async (name: string) => {
    const q = name.trim();
    if (q.replace(/\s/g, "").length < 2) {
      setError({ title: "검색어를 확인해 주세요", message: "학교 이름은 공백을 빼고 2자 이상 입력해 주세요." });
      return;
    }
    const id = ++searchSeq.current;
    setSearching(true);
    setError(null);
    setAdded(null);
    setPending(null);
    try {
      const r = await searchNeisSchools(q);
      if (id !== searchSeq.current) return;
      setResults(r.schools);
      setSearchedName(q);
    } catch (e) {
      if (id !== searchSeq.current) return;
      setResults(null);
      setError(describeError(e));
    } finally {
      if (id === searchSeq.current) setSearching(false);
    }
  }, []);

  const add = useCallback(
    async (neisCode: string) => {
      if (adding) return;
      setAdding(neisCode);
      setError(null);
      try {
        const r = await addSchool(neisCode);
        setAdded(r);
        setPending(null);
        setResults((list) => list?.map((s) => (s.neis_code === neisCode ? { ...s, registered: true } : s)) ?? null);
        // 등록 학교 목록은 다시 읽는다(실패해도 추가 결과에는 영향 없다).
        void client.invalidateQueries({ queryKey: queryKeys.managedSchools });
      } catch (e) {
        if (e instanceof ApiError && e.code === "FRESH_MFA_REQUIRED") setPending(neisCode);
        else if (e instanceof ApiError && e.code === "SCHOOL_ALREADY_REGISTERED") setResults((list) => list?.map((s) => (s.neis_code === neisCode ? { ...s, registered: true } : s)) ?? null);
        setError(describeError(e));
      } finally {
        setAdding(null);
      }
    },
    [adding, client],
  );

  /** 관할에서 제외한다. 같은 교육청 담당 모두의 목록에서 빠진다(학교 계정·기록은 그대로). */
  const exclude = useCallback(async (schoolId: string, name: string) => {
    if (excluding) return;
    setExcluding(schoolId);
    setError(null);
    setExcludedName(null);
    try {
      await excludeManagedSchool(schoolId);
      setPendingExclude(null);
      setExcludedName(name);
      // 검색 결과의 '등록됨' 표시와 관리자 계정 화면의 학교 목록도 낡은 값이 된다.
      setResults((list) => list?.map((r) => (r.name === name ? { ...r, registered: false } : r)) ?? null);
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.managedSchools }),
        client.invalidateQueries({ queryKey: queryKeys.educationOverview }),
      ]);
    } catch (e) {
      if (e instanceof ApiError && e.code === "FRESH_MFA_REQUIRED") setPendingExclude({ id: schoolId, name });
      setError(describeError(e));
      // 이미 제외됐거나(404) 다른 담당자가 먼저 바꿨을 수 있어서 목록을 다시 읽는다.
      if (e instanceof ApiError && e.status === 404) void client.invalidateQueries({ queryKey: queryKeys.managedSchools });
    } finally {
      setExcluding(null);
    }
  }, [excluding, client]);

  /** 패스키로 다시 확인(로그인과 같은 절차)한 뒤 멈췄던 관할 제외를 이어서 한다. */
  const confirmExcludeReauth = useCallback(async () => {
    if (!pendingExclude || reauthBusy || excluding) return;
    if (!passkeySupported()) {
      setError({ title: "이 브라우저에서는 패스키를 쓸 수 없어요", message: "주소가 http://localhost:3000인지 확인해 주세요." });
      return;
    }
    setReauthBusy(true);
    setError(null);
    try {
      await verifyPasskey(await authenticate(await getPasskeyOptions()));
    } catch (e) {
      setError(describeWebAuthnError(e) ?? describeError(e));
      setReauthBusy(false);
      return;
    }
    setReauthBusy(false);
    await exclude(pendingExclude.id, pendingExclude.name);
  }, [pendingExclude, reauthBusy, excluding, exclude]);

  /** 패스키로 다시 확인(로그인과 같은 절차)한 뒤 멈췄던 학교 추가를 이어서 한다. */
  const confirmReauth = useCallback(async () => {
    if (!pending || reauthBusy || adding) return;
    if (!passkeySupported()) {
      setError({ title: "이 브라우저에서는 패스키를 쓸 수 없어요", message: "주소가 http://localhost:3000인지 확인해 주세요." });
      return;
    }
    setReauthBusy(true);
    setError(null);
    try {
      await verifyPasskey(await authenticate(await getPasskeyOptions()));
    } catch (e) {
      setError(describeWebAuthnError(e) ?? describeError(e));
      setReauthBusy(false);
      return;
    }
    setReauthBusy(false);
    const code = pending;
    setPending(null);
    await add(code);
  }, [pending, reauthBusy, adding, add]);

  return {
    /** 담당 교육청·등록 학교를 읽는 중이거나 실패한 상태 */
    isPending: overview.isPending || managed.isPending,
    loadError: useMemo(() => { const e = overview.error ?? managed.error; return e ? describeError(e) : null; }, [overview.error, managed.error]),
    refetch: () => Promise.all([overview.refetch(), managed.refetch()]),
    officeCode: overview.data?.office_code ?? null,
    schools: managed.data ?? NO_SCHOOLS,
    results, searchedName, searching, adding, error, added,
    needsReauth: pending !== null, reauthBusy,
    search, add, confirmReauth,
    exclude, excluding, excludedName, needsExcludeReauth: pendingExclude !== null, confirmExcludeReauth,
  };
}
