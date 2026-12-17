"use client";

import { useCallback, useRef, useState } from "react";
import {
  changeTemporaryPassword, getActivationOptions, getPasskeyOptions, getSession, login, logout, verifyActivation, verifyPasskey,
} from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/http";
import { describeError, type DescribedError } from "@/lib/api/errors";
import { resetAccess } from "@/lib/api/access";
import { clearQueryCache } from "@/lib/query/client";
import type { SessionNext } from "@/lib/api/types";
import { authenticate, describeWebAuthnError, passkeySupported, register } from "@/lib/api/webauthn";

/** password → (임시 비밀번호면 changePassword) → passkey(2단계) → device(앱 기기 처리가 남음) → done */
export type Step = "password" | "changePassword" | "passkey" | "device" | "done";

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
  /** 임시 비밀번호를 새 비밀번호로 바꾼 직후(로그인 화면에 안내를 띄우려고) */
  const [passwordChanged, setPasswordChanged] = useState(false);
  /** 렌더를 기다리지 않고 중복 실행을 막는다(빠른 더블클릭). */
  const running = useRef(false);
  /** 비동기 응답이 올 때 최신 단계를 읽기 위한 값(클로저 값은 오래된 값이다). */
  const stepRef = useRef<Step>("password");
  const changeStep = useCallback((next: Step) => {
    stepRef.current = next;
    setStep(next);
  }, []);

  const run = useCallback(
    async (action: () => Promise<void>) => {
      if (running.current) return;
      running.current = true;
      setBusy(true);
      setError(null);
      try {
        await action();
      } catch (e) {
        if ((e as { unsupported?: boolean }).unsupported) setError(UNSUPPORTED);
        else if (describeWebAuthnError(e)) setError(describeWebAuthnError(e));
        else if (e instanceof ApiError && e.code === "TRANSFER_CONFIRMATION_REQUIRED") setNeedsTransfer(true);
        else setError(describeError(e));
      } finally {
        running.current = false;
        setBusy(false);
      }
    },
    [],
  );

  /**
   * 서버가 알려 준 state·next로 다음 단계를 정한다. READY가 아니면 앱에서 마칠 일이 남은 것이다.
   * 모르는 조합은 다시 조회하지 않고(서버가 같은 값을 계속 주면 반복된다) 고정된 단계로 보낸다.
   */
  const route = useCallback((state: string, next: SessionNext) => {
    if (next === "READY" && state === "ACTIVE") changeStep("done");
    else if (next === "PASSKEY" || state === "REAUTH_REQUIRED") changeStep("passkey");
    else {
      setDeviceNext(next);
      changeStep("device");
    }
  }, [changeStep]);

  const resume = useCallback(async (signal?: AbortSignal) => {
    try {
      const session = await getSession(signal);
      // 기다리는 사이 사용자가 이미 다음 단계로 갔거나 화면이 닫혔으면 덮어쓰지 않는다.
      if (signal?.aborted || stepRef.current !== "password") return;
      route(session.state, session.next);
    } catch {
      // 세션이 없거나 확인하지 못하면 비밀번호 단계에서 시작한다.
    }
  }, [route]);

  /** 패스키 인증 한 번. 세션 이전 승인이 필요하면 호출한 쪽(run)이 TRANSFER_CONFIRMATION_REQUIRED로 받아 안내한다. */
  const verifyWithPasskey = useCallback(
    async (approveTransfer: boolean) => {
      if (!passkeySupported()) throw Object.assign(new Error("unsupported"), { unsupported: true });
      setNeedsTransfer(false);
      const options = await getPasskeyOptions(approveTransfer);
      const result = await verifyPasskey(await authenticate(options));
      route(result.state, result.next);
    },
    [route],
  );

  const goBack = useCallback(() => {
    changeStep("password");
    setDeviceNext(null);
    setError(null);
    setNeedsTransfer(false);
  }, [changeStep]);

  return {
    step, deviceNext, busy, error, needsTransfer, activated, passwordChanged,
    reset: goBack,
    clearError: () => setError(null),
    /** 이미 로그인 중인(새로고침한) 세션이면 처음부터 다시 묻지 않고 이어서 간다. 세션이 없으면 조용히 넘어간다. */
    resume,
    /** 서버 세션을 끝내고 처음으로 돌아간다. */
    signOut: () =>
      run(async () => {
        try {
          await logout();
        } catch {
          // 이미 끝난 세션이어도 같은 결과다.
        }
        resetAccess();
        clearQueryCache();
        goBack();
      }),
    /** 새 비밀번호를 먼저 정해야 하는 임시 비밀번호 로그인이면 true를 돌려준다(화면이 그동안만 임시 비밀번호를 기억한다). */
    signIn: async (loginId: string, password: string) => {
      let changeRequired = false;
      await run(async () => {
        try {
          await login({ login_id: loginId.trim().toLowerCase(), password });
        } catch (e) {
          // 학교 관리자가 초기화한 임시 비밀번호로 로그인하면 세션 없이 이 코드가 온다. 새 비밀번호를 정하게 한다.
          if (e instanceof ApiError && e.code === "PASSWORD_CHANGE_REQUIRED") {
            changeRequired = true;
            changeStep("changePassword");
            return;
          }
          throw e;
        }
        const session = await getSession();
        route(session.state, session.next);
        // 비밀번호가 맞으면 버튼을 한 번 더 누르지 않고 바로 패스키 확인을 띄운다.
        // 취소하거나 실패하면 패스키 단계 화면에 남아 버튼으로 다시 시도할 수 있다.
        if (session.next === "PASSKEY") await verifyWithPasskey(false);
      });
      return changeRequired;
    },
    /** 패스키로 인증한다. 다른 기기의 세션을 옮기는 경우에는 사용자가 승인해야 approveTransfer로 다시 부른다. */
    passkey: (approveTransfer = false) =>
      run(async () => {
        if (!passkeySupported()) throw Object.assign(new Error("unsupported"), { unsupported: true });
        const options = await getPasskeyOptions(approveTransfer);
        const result = await verifyPasskey(await authenticate(options));
        // 승인은 성공했을 때만 거둔다. 패스키 창을 취소하면 다음 시도에서도 승인 상태를 유지한다.
        setNeedsTransfer(false);
        route(result.state, result.next);
      }),
    /** 활성화를 마쳤으면 true. 화면은 이때만 입력값을 비운다. */
    activate: async (input: { login_id: string; activation_code: string; password: string }) => {
      let done = false;
      await run(async () => {
        if (!passkeySupported()) {
          setError(UNSUPPORTED);
          return;
        }
        const options = await getActivationOptions({ ...input, login_id: input.login_id.trim().toLowerCase() });
        await verifyActivation(await register(options));
        setActivated(true);
        done = true;
      });
      return done;
    },
    clearActivated: () => setActivated(false),
    clearPasswordChanged: () => setPasswordChanged(false),
    /**
     * 임시 비밀번호를 새 비밀번호로 바꾼다. 바꿨으면 true이고, 로그인 화면으로 돌아가 새 비밀번호로 다시 로그인하게 한다
     * (세션은 이 요청으로 만들어지지 않는다). 화면은 true일 때만 입력값을 비운다.
     */
    changeTemporary: async (input: { login_id: string; temporary_password: string; new_password: string }) => {
      let done = false;
      await run(async () => {
        try {
          await changeTemporaryPassword({ ...input, login_id: input.login_id.trim().toLowerCase() });
        } catch (e) {
          // 만료되었거나 이미 쓴 임시 비밀번호는 INVALID_LOGIN(401)으로 온다. 일반 로그인 실패 문구와 구분해 안내한다.
          if (e instanceof ApiError && e.code === "INVALID_LOGIN") {
            throw new ApiError(e.status, "TEMP_PASSWORD_INVALID", e.serverMessage);
          }
          throw e;
        }
        done = true;
        setPasswordChanged(true);
        goBack();
      });
      return done;
    },
  };
}
