"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  batchStaffAccounts, deleteAccount, getAccounts, getDuties, getOverview, getStaffAccess, listAllAccounts,
  issueTemporaryPassword, provisionStaff, reissueActivationCode, resetStaffDevice, resumeAccount, suspendAccount,
} from "@/lib/api/endpoints";
import { STAFF_ACCOUNT_BATCH_MAX } from "@/lib/api/types";
import { uniqueBy } from "@/lib/api/uniqueBy";
import type {
  AccountIssueRequest, AccountState, Duty, StaffAccess, StaffAccountBatchAction, StaffAccountBatchFailureCode,
} from "@/lib/api/types";
import { describeError, type DescribedError } from "@/lib/school/errors";
import type { IssuedStaff, SchoolContext, StaffAccount } from "@/lib/school/types";
import { toast } from "@/lib/ui/toast";

const BATCH_DONE = { suspend: "정지", resume: "재개", delete: "삭제" } as const;

type Status = "loading" | "ready" | "error";

/** 일괄 처리 결과 요약: 처리한 계정 수와 실패한 계정(사유 포함) */
export type BatchOutcome = { action: StaffAccountBatchAction; ok: number; failed: { user_id: string; code: StaffAccountBatchFailureCode }[] };

/** 계정 목록 조건: 상태(빈 문자열이면 전체)와 아이디 검색어 */
export type AccountFilter = { state: AccountState | ""; q: string };

/**
 * 교직원 계정 화면 공통 상태. 학교·계정·업무 목록을 모두 서버(API)에서 가져온다.
 * 발급 직후의 활성화 코드는 메모리(issued)에만 두고 닫으면 사라진다(storage·로그 금지).
 */
export function useSchoolIam() {
  const [status, setStatus] = useState<Status>("loading");
  const [context, setContext] = useState<SchoolContext | null>(null);
  const [accounts, setAccounts] = useState<StaffAccount[]>([]);
  const [duties, setDuties] = useState<Duty[]>([]);
  const [loadError, setLoadError] = useState<DescribedError | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DescribedError | null>(null);
  const [issued, setIssued] = useState<IssuedStaff | null>(null);
  const [batchOutcome, setBatchOutcome] = useState<BatchOutcome | null>(null);
  const [deviceReset, setDeviceReset] = useState<{ login_id: string; name: string } | null>(null);
  const [filter, setFilterState] = useState<AccountFilter>({ state: "", q: "" });
  const [truncated, setTruncated] = useState(false);
  const filterRef = useRef(filter);
  const seq = useRef(0);

  const load = useCallback(async (showLoading: boolean) => {
    const id = ++seq.current;
    if (showLoading) {
      setStatus("loading");
      setLoadError(null);
    }
    try {
      const f = filterRef.current;
      const [overview, all, duty] = await Promise.all([
        getOverview(),
        listAllAccounts((after) => getAccounts({ after, limit: 100, state: f.state || null, q: f.q || null })),
        getDuties(),
      ]);
      if (id !== seq.current) return;
      setContext({ school: overview.school, admin_login_id: overview.login_id });
      setTruncated(all.truncated);
      setAccounts(uniqueBy(all.accounts, (a) => a.user_id));
      setDuties(uniqueBy(duty.duties, (d) => d.code));
      setStatus("ready");
    } catch (e) {
      if (id !== seq.current) return;
      if (showLoading) {
        setStatus("error");
        setLoadError(describeError(e));
      }
    }
  }, []);

  useEffect(() => {
    // 마운트 직후 한 번 불러온다.
    const t = setTimeout(() => load(true), 0);
    return () => {
      clearTimeout(t);
      seq.current += 1;
    };
  }, [load]);

  /** 변경을 한 번에 하나씩 실행한다. 성공하면 서버 목록을 다시 받는다. */
  const mutate = useCallback(
    async (action: () => Promise<unknown>, done?: { title: string; message?: string }): Promise<boolean> => {
      if (busy) return false;
      setBusy(true);
      setError(null);
      try {
        await action();
        await load(false);
        if (done) toast.success(done.title, done.message);
        return true;
      } catch (e) {
        setError(describeError(e));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [busy, load],
  );

  /** 모양이 바뀌지 않아야 다시 그려질 때마다 서버를 부르지 않는다. */
  const loadAccess = useCallback((userId: string): Promise<StaffAccess> => getStaffAccess(userId), []);

  return {
    status,
    context,
    staff: accounts,
    duties,
    loadError,
    busy,
    error,
    issued,
    reload: () => load(true),
    /** 계정 목록만 조용히 다시 받는다(일괄 발급이 끝난 뒤). */
    refresh: () => load(false),
    filter,
    truncated,
    /** 조건을 바꾸면 서버에서 그 조건으로 다시 받아 온다. */
    setFilter: (next: AccountFilter) => {
      filterRef.current = next;
      setFilterState(next);
      // 입력 중인 발급 폼이 사라지지 않게 화면 전체를 로딩으로 바꾸지 않고 조용히 다시 받는다.
      void load(false);
    },
    clearError: useCallback(() => setError(null), []),
    dismissIssued: useCallback(() => setIssued(null), []),
    /** 한 명 발급: 명단 없이 이름·연락처·이메일과 담당 업무로 계정을 만든다. */
    issueStaff: (input: AccountIssueRequest) =>
      mutate(async () => {
        const r = await provisionStaff({ account: input });
        setIssued({ login_id: r.login_id, name: input.name, activation_code: r.activation_code, expires_in: r.expires_in });
      }),
    suspend: (userId: string) => mutate(() => suspendAccount(userId), { title: "계정을 정지했어요" }),
    /** 휴대폰을 바꾼 교사의 기기를 해제한다. 성공하면 안내용으로 계정을 기억한다. */
    resetDevice: (a: { user_id: string; login_id: string; name: string | null }) =>
      mutate(async () => {
        await resetStaffDevice(a.user_id);
        setDeviceReset({ login_id: a.login_id, name: a.name ?? "" });
      }, {
        title: "기기를 초기화했어요",
        message: `${a.name || a.login_id} 선생님의 기기가 초기화됐어요. 새 휴대폰에서 앱을 열어 기기를 다시 등록하도록 안내해 주세요.`,
      }),
    deviceReset,
    dismissDeviceReset: useCallback(() => setDeviceReset(null), []),
    batchOutcome,
    dismissBatchOutcome: useCallback(() => setBatchOutcome(null), []),
    /** 고른 계정을 한꺼번에 정지·재개·삭제한다. 서버 한도(100명)씩 나눠 보내고 계정별 결과를 모은다. */
    batch: (action: StaffAccountBatchAction, userIds: string[]) =>
      mutate(async () => {
        setBatchOutcome(null);
        let ok = 0;
        const failed: BatchOutcome["failed"] = [];
        for (let i = 0; i < userIds.length; i += STAFF_ACCOUNT_BATCH_MAX) {
          try {
            const r = await batchStaffAccounts(action, userIds.slice(i, i + STAFF_ACCOUNT_BATCH_MAX));
            for (const x of r.results) {
              if (x.ok) ok += 1;
              else failed.push({ user_id: x.user_id, code: x.code });
            }
          } catch (e) {
            // 앞서 처리된 결과는 남기고 화면에 보인 뒤 오류를 올린다.
            setBatchOutcome({ action, ok, failed });
            throw e;
          }
        }
        setBatchOutcome({ action, ok, failed });
        // 실패가 있으면 화면의 결과 목록이 이유를 보여 주고, 전부 성공했을 때만 토스트로 알린다.
        if (failed.length === 0) toast.success(`${BATCH_DONE[action]} ${ok}개를 처리했어요`);
      }),
    remove: (userId: string) => mutate(() => deleteAccount(userId), { title: "계정을 삭제했어요" }),
    resume: (userId: string) => mutate(() => resumeAccount(userId), { title: "계정을 재개했어요" }),
    reissueCode: (a: { user_id: string; login_id: string; name: string | null }) =>
      mutate(async () => {
        const r = await reissueActivationCode(a.user_id);
        setIssued({ login_id: a.login_id, name: a.name ?? "", activation_code: r.activation_code, expires_in: r.expires_in });
      }),
    /** 비밀번호를 초기화하고 임시 비밀번호를 발급한다. 임시 비밀번호는 메모리(issued)에만 두고 닫으면 사라진다. */
    resetPassword: (a: { user_id: string; login_id: string; name: string | null }) =>
      mutate(async () => {
        const r = await issueTemporaryPassword(a.user_id);
        setIssued({ kind: "password", login_id: a.login_id, name: a.name ?? "", activation_code: r.temporary_password, expires_in: r.expires_in });
      }),
    /** 계정의 학교 역할과 열람 범위를 읽는다(읽기 전용). */
    loadAccess,
  };
}
