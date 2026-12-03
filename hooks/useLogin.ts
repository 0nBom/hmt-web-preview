"use client";

import { useCallback, useState } from "react";
import {
  getActivationOptions, getPasskeyOptions, getSession, login, logout, verifyActivation, verifyPasskey,
} from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/http";
import { describeError, type DescribedError } from "@/lib/api/errors";
import type { SessionNext } from "@/lib/api/types";
import { authenticate, isCancelled, passkeySupported, register } from "@/lib/api/webauthn";

/** password → passkey(2단계) → device(앱 기기 처리가 남음) → done */
export type Step = "password" | "passkey" | "device" | "done";

const CANCELLED: DescribedError = { title: "패스키 확인을 취소했어요", message: "다시 시도해 주세요." };
const UNSUPPORTED: DescribedError = {
  title: "이 브라우저에서는 패스키를 쓸 수 없어요",
  message: "주소가 http://localhost:3000인지 확인하고, 패스키를 지원하는 브라우저로 열어 주세요.",
};

/**
 * 로그인(아이디·비밀번호 → 패스키)과 계정 활성화(코드 + 비밀번호 설정 → 패스키 등록) 흐름.
 * 다음에 갈 곳은 서버가 알려 주는 `next`(세션·패스키 검증 응답)만 보고 정한다.
 * 비밀번호와 활성화 코드는 요청에만 쓰고 이 훅에 저장하지 않는다.
 */
export function useLogin() {
  const [step, setStep] = useState<Step>("password");
  const [deviceNext, setDeviceNext] = useState<SessionNext | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DescribedError | null>(null);
  /** 세션 이전 승인을 한 번 더 확인해야 하는 경우 */
  const [needsTransfer, setNeedsTransfer] = useState(false);
  const [activated, setActivated] = useState(false);

  const run = useCallback(
    async (action: () => Promise<void>) => {
      if (busy) return;
      setBusy(true);
      setError(null);
      try {
        await action();
      } catch (e) {
        if ((e as { unsupported?: boolean }).unsupported) setError(UNSUPPORTED);
        else if (isCancelled(e)) setError(CANCELLED);
        else if (e instanceof ApiError && e.code === "TRANSFER_CONFIRMATION_REQUIRED") setNeedsTransfer(true);
        else setError(describeError(e));
      } finally {
        setBusy(false);
      }
    },
    [busy],
  );

  /** 서버가 알려 준 state·next로 다음 단계를 정한다. READY가 아니면 앱에서 마칠 일이 남은 것이다. */
  const route = useCallback((state: string, next: SessionNext) => {
    if (next === "READY" && state === "ACTIVE") setStep("done");
    else if (next === "PASSKEY") setStep("passkey");
    else {
      setDeviceNext(next);
      setStep("device");
    }
  }, []);

  const resume = useCallback(async () => {
    try {
      const session = await getSession();
      route(session.state, session.next);
    } catch {
      // 세션이 없거나 확인하지 못하면 비밀번호 단계에서 시작한다.
    }
  }, [route]);

  const goBack = useCallback(() => {
    setStep("password");
    setDeviceNext(null);
    setError(null);
    setNeedsTransfer(false);
  }, []);

  return {
    step, deviceNext, busy, error, needsTransfer, activated,
    reset: goBack,
    clearError: () => setError(null),
    /** 이미 로그인 중인(새로고침한) 세션이면 처음부터 다시 묻지 않고 이어서 간다. 세션이 없으면 조용히 넘어간다. */
    resume: resume,
    /** 서버 세션을 끝내고 처음으로 돌아간다. */
    signOut: () =>
      run(async () => {
        try {
          await logout();
        } catch {
          // 이미 끝난 세션이어도 같은 결과다.
        }
        goBack();
      }),
    signIn: (loginId: string, password: string) =>
      run(async () => {
        await login({ login_id: loginId.trim().toLowerCase(), password });
        const session = await getSession();
        route(session.state, session.next);
      }),
    /** 패스키로 인증한다. 다른 기기의 세션을 옮기는 경우에는 사용자가 승인해야 approveTransfer로 다시 부른다. */
    passkey: (approveTransfer = false) =>
      run(async () => {
        if (!passkeySupported()) throw Object.assign(new Error("unsupported"), { unsupported: true });
        setNeedsTransfer(false);
        const options = await getPasskeyOptions(approveTransfer);
        const result = await verifyPasskey(await authenticate(options));
        route(result.state, result.next);
      }),
    activate: (input: { login_id: string; activation_code: string; password: string }) =>
      run(async () => {
        if (!passkeySupported()) {
          setError(UNSUPPORTED);
          return;
        }
        const options = await getActivationOptions({ ...input, login_id: input.login_id.trim().toLowerCase() });
        await verifyActivation(await register(options));
        setActivated(true);
      }),
    clearActivated: () => setActivated(false),
  };
}
