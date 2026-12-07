"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { addSchool, getEducationOverview, getManagedSchools, getPasskeyOptions, searchNeisSchools, verifyPasskey } from "@/lib/api/endpoints";
import { describeError as describeApiError, type DescribedError } from "@/lib/api/errors";
import { ApiError } from "@/lib/api/http";
import { authenticate, describeWebAuthnError, passkeySupported } from "@/lib/api/webauthn";
import type { AddedSchool, NeisSchool, School } from "@/lib/api/types";

type Status = "loading" | "ready" | "error";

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
  const [status, setStatus] = useState<Status>("loading");
  const [officeCode, setOfficeCode] = useState<string | null>(null);
  const [schools, setSchools] = useState<School[]>([]);
  const [loadError, setLoadError] = useState<DescribedError | null>(null);
  const [results, setResults] = useState<NeisSchool[] | null>(null);
  const [searchedName, setSearchedName] = useState("");
  const [searching, setSearching] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);
  const [error, setError] = useState<DescribedError | null>(null);
  const [added, setAdded] = useState<AddedSchool | null>(null);
  /** 방금 FRESH_MFA_REQUIRED로 멈춘 학교(NEIS 코드). 패스키로 확인하면 같은 학교를 다시 추가한다. */
  const [pending, setPending] = useState<string | null>(null);
  const [reauthBusy, setReauthBusy] = useState(false);
  const seq = useRef(0);
  const searchSeq = useRef(0);

  const load = useCallback(async () => {
    const id = ++seq.current;
    setStatus("loading");
    setLoadError(null);
    try {
      const [overview, managed] = await Promise.all([getEducationOverview(), getManagedSchools()]);
      if (id !== seq.current) return;
      setOfficeCode(overview.office_code);
      setSchools(managed.schools);
      setStatus("ready");
    } catch (e) {
      if (id !== seq.current) return;
      setLoadError(describeError(e));
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => {
      clearTimeout(t);
      seq.current += 1;
    };
  }, [load]);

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
        const managed = await getManagedSchools().catch(() => null);
        if (managed) setSchools(managed.schools);
      } catch (e) {
        if (e instanceof ApiError && e.code === "FRESH_MFA_REQUIRED") setPending(neisCode);
        else if (e instanceof ApiError && e.code === "SCHOOL_ALREADY_REGISTERED") setResults((list) => list?.map((s) => (s.neis_code === neisCode ? { ...s, registered: true } : s)) ?? null);
        setError(describeError(e));
      } finally {
        setAdding(null);
      }
    },
    [adding],
  );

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
    status, officeCode, schools, loadError, results, searchedName, searching, adding, error, added,
    needsReauth: pending !== null, reauthBusy,
    reload: load, search, add, confirmReauth,
  };
}
