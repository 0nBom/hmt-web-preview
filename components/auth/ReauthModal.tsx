"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getPasskeyOptions, verifyPasskey } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/http";
import { describeError, type DescribedError } from "@/lib/api/errors";
import { setReauthHandler } from "@/lib/api/reauth";
import { authenticate, isCancelled, passkeySupported } from "@/lib/api/webauthn";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";

/**
 * 로그인 세션은 있는데 서버가 패스키 재확인을 요구할 때 로그인 화면으로 가지 않고 띄우는 모달.
 * 패스키 확인에 성공하면 막혔던 요청이 자동으로 다시 실행되고, 닫으면 그 요청은 원래 오류로 끝난다.
 * 루트 레이아웃에 한 번만 둔다.
 */
export function ReauthModal() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DescribedError | null>(null);
  const [needsTransfer, setNeedsTransfer] = useState(false);
  const settle = useRef<((ok: boolean) => void) | null>(null);

  useEffect(
    () =>
      setReauthHandler(
        () =>
          new Promise<boolean>((resolve) => {
            settle.current = resolve;
            setError(null);
            setNeedsTransfer(false);
            setOpen(true);
          }),
      ),
    [],
  );

  const close = useCallback((ok: boolean) => {
    setOpen(false);
    setBusy(false);
    settle.current?.(ok);
    settle.current = null;
  }, []);

  const confirm = useCallback(
    async (approveTransfer: boolean) => {
      if (busy) return;
      setBusy(true);
      setError(null);
      try {
        if (!passkeySupported()) {
          setError({ title: "이 브라우저에서는 패스키를 쓸 수 없어요", message: "패스키를 지원하는 브라우저에서 https 또는 localhost 주소로 열어 주세요." });
          setBusy(false);
          return;
        }
        setNeedsTransfer(false);
        const options = await getPasskeyOptions(approveTransfer);
        const result = await verifyPasskey(await authenticate(options));
        if (result.state !== "ACTIVE") {
          setError({ title: "확인을 마치지 못했어요", message: "처음부터 다시 로그인해 주세요." });
          setBusy(false);
          return;
        }
        close(true);
      } catch (e) {
        setBusy(false);
        if (isCancelled(e)) setError({ title: "패스키 확인을 취소했어요", message: "다시 시도하거나 닫아 주세요." });
        else if (e instanceof ApiError && e.code === "TRANSFER_CONFIRMATION_REQUIRED") setNeedsTransfer(true);
        else setError(describeError(e));
      }
    },
    [busy, close],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) close(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, close]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 print:hidden">
      <div role="dialog" aria-modal="true" aria-labelledby="reauth-title" className="w-full max-w-[420px] space-y-4 rounded-2xl border border-line bg-surface p-6 shadow-xl">
        <h2 id="reauth-title" className="text-lg font-bold text-ink">패스키로 다시 확인해 주세요</h2>
        <p className="text-sm leading-6 text-muted">중요한 작업이라 본인 확인을 한 번 더 해야 해요. 확인하면 하던 작업을 이어서 해요.</p>
        {needsTransfer ? (
          <Notice tone="warn" title="다른 기기의 로그인 상태를 옮길까요?">이미 다른 곳에서 로그인한 계정이에요. 옮기면 그쪽 로그인은 끊겨요.</Notice>
        ) : null}
        {error ? <Notice tone="error" title={error.title}>{error.message}</Notice> : null}
        <div className="flex gap-2">
          <Button className="flex-1" disabled={busy} onClick={() => close(false)}>닫기</Button>
          <Button autoFocus variant="primary" className="flex-1" disabled={busy} onClick={() => void confirm(needsTransfer)}>
            {busy ? "확인하는 중…" : needsTransfer ? "옮기고 패스키로 확인" : "패스키로 확인"}
          </Button>
        </div>
      </div>
    </div>
  );
}
