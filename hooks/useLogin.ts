"use client";

import { useCallback, useState } from "react";
import { getActivationOptions, getPasskeyOptions, getSession, login, verifyActivation, verifyPasskey } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/http";
import { describeError, type DescribedError } from "@/lib/api/errors";
import { authenticate, isCancelled, passkeySupported, register } from "@/lib/api/webauthn";

/** password → passkey(2단계) → done. needsDevice는 앱 기기 등록이 먼저 필요한 상태다. */
export type Step = "password" | "passkey" | "device" | "done";

const CANCELLED: DescribedError = { title: "패스키 확인을 취소했어요", message: "다시 시도해 주세요." };
const UNSUPPORTED: DescribedError = {
  title: "이 브라우저에서는 패스키를 쓸 수 없어요",
  message: "주소가 http://localhost:3000인지 확인하고, 패스키를 지원하는 브라우저로 열어 주세요.",
};

/**
 * 로그인(아이디·비밀번호 → 패스키)과 계정 활성화(코드 + 비밀번호 설정 → 패스키 등록) 흐름.
 * 비밀번호와 활성화 코드는 요청에만 쓰고 이 훅에 저장하지 않는다.
 */
export function useLogin() {
  const [step, setStep] = useState<Step>("password");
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

  /** 세션 상태의 next를 보고 다음 단계로 간다. */
  const advance = useCallback(async () => {
    const session = await getSession();
    // ACTIVE여도 next가 REGISTER_APP_DEVICE면 앱 기기 등록 전이라 데이터 API가 막혀 있다. 안내하고 화면으로는 보낸다.
    if (session.state === "ACTIVE" || session.next === "READY") setStep("done");
    else if (session.next === "PASSKEY") setStep("passkey");
    else setStep("device");
  }, []);

  return {
    step, busy, error, needsTransfer, activated,
    reset: () => {
      setStep("password");
      setError(null);
      setNeedsTransfer(false);
    },
    clearError: () => setError(null),
    signIn: (loginId: string, password: string) =>
      run(async () => {
        await login({ login_id: loginId.trim().toLowerCase(), password });
        await advance();
      }),
    /** 패스키로 인증한다. 다른 기기의 세션을 옮기는 경우에는 사용자가 승인해야 approveTransfer로 다시 부른다. */
    passkey: (approveTransfer = false) =>
      run(async () => {
        if (!passkeySupported()) throw Object.assign(new Error("unsupported"), { unsupported: true });
        setNeedsTransfer(false);
        const options = await getPasskeyOptions(approveTransfer);
        await verifyPasskey(await authenticate(options));
        setStep("done");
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
