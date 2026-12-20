"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { getMyAppDevice, getPasskeyOptions, issueAppHandoff, resetMyAppDevice, verifyPasskey } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/http";
import { describeError, type DescribedError } from "@/lib/api/errors";
import { authenticate, describeWebAuthnError, passkeySupported } from "@/lib/api/webauthn";

/** 서버가 정한 유효 시간(최대 2분). 서버·브라우저 시계가 어긋나 expires_at을 믿을 수 없을 때 쓴다. */
const TTL_SECONDS = 120;

export type HandoffStatus = "idle" | "issuing" | "active" | "expired";

/**
 * 앱 연결 QR 발급. 코드는 일회용·2분이라 화면 상태로만 들고, 만료되면 바로 버린다(저장·로그 없음).
 * 새로 발급하면 이전 코드는 서버에서 즉시 만료된다.
 */
export function useAppHandoff() {
  const [status, setStatus] = useState<HandoffStatus>("idle");
  const [code, setCode] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [error, setError] = useState<DescribedError | null>(null);
  /** 패스키를 최근에 확인하지 않아 한 번 더 확인해야 하는 경우 */
  const [needsReauth, setNeedsReauth] = useState(false);
  const client = useQueryClient();
  const [resetting, setResetting] = useState(false);
  const deviceQuery = useQuery({
    queryKey: queryKeys.appDevice,
    queryFn: ({ signal }) => getMyAppDevice(signal),
    staleTime: 0,
    gcTime: 0,
    refetchInterval: (query) => status === "active" && query.state.data?.device === null ? 10000 : false,
  });
  const deadline = useRef(0);
  const busy = useRef(false);

  const clear = useCallback(() => {
    deadline.current = 0;
    setCode(null);
    setExpiresAt(null);
    setRemaining(0);
  }, []);

  useEffect(() => {
    if (status !== "active") return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) {
        clear();
        setStatus("expired");
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [status, clear]);

  const reset = useCallback(async (deviceId: string) => {
    if (busy.current) return false;
    busy.current = true;
    setResetting(true);
    setError(null);
    try {
      // The shared HTTP handler prompts for a passkey on FRESH_MFA_REQUIRED.
      await resetMyAppDevice(deviceId);
      clear();
      setStatus("idle");
      setNeedsReauth(false);
      await client.cancelQueries({ queryKey: queryKeys.appDevice });
      client.setQueryData(queryKeys.appDevice, { device: null });
      return true;
    } catch (e) {
      setError(describeError(e));
      void client.invalidateQueries({ queryKey: queryKeys.appDevice });
      return false;
    } finally {
      busy.current = false;
      setResetting(false);
    }
  }, [clear, client]);

  const issue = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setStatus("issuing");
    setError(null);
    setNeedsReauth(false);
    clear();
    try {
      const issued = await issueAppHandoff();
      const fromServer = (Date.parse(issued.expires_at) - Date.now()) / 1000;
      const seconds = fromServer > 0 && fromServer <= TTL_SECONDS + 10 ? fromServer : TTL_SECONDS;
      deadline.current = Date.now() + seconds * 1000;
      setCode(issued.code);
      setExpiresAt(issued.expires_at);
      setStatus("active");
    } catch (e) {
      setStatus("idle");
      if (e instanceof ApiError && e.code === "FRESH_MFA_REQUIRED") setNeedsReauth(true);
      else setError(describeError(e));
    } finally {
      busy.current = false;
    }
  }, [clear]);

  /** 패스키를 다시 확인한 뒤 발급을 이어서 한다. */
  const reauthenticate = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    try {
      if (!passkeySupported()) {
        setError({ title: "이 브라우저에서는 패스키를 쓸 수 없어요", message: "주소가 http://localhost:3000인지 확인하고, 패스키를 지원하는 브라우저로 열어 주세요." });
        return;
      }
      const options = await getPasskeyOptions();
      await verifyPasskey(await authenticate(options));
      setNeedsReauth(false);
    } catch (e) {
      setError(describeWebAuthnError(e) ?? describeError(e));
      return;
    } finally {
      busy.current = false;
    }
    await issue();
  }, [issue]);

  return { status, code, expiresAt, remaining, error, needsReauth, issue, reauthenticate, deviceQuery, reset, resetting };
}
