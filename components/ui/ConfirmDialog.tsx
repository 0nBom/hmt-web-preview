"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Button } from "./Button";

export type ConfirmOptions = {
  title: string;
  message?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** danger면 실수로 Enter를 눌러도 실행되지 않게 취소 버튼에 먼저 포커스를 둔다. */
  tone?: "default" | "danger";
};

type Request = ConfirmOptions & { resolve: (ok: boolean) => void };

/**
 * 되돌릴 수 없는 작업 앞에서 쓰는 공통 확인창. `window.confirm` 대신 쓴다.
 * `const { confirm, dialog } = useConfirm();` 로 받아 `{dialog}`를 화면 어디에든 렌더하고,
 * `if (!(await confirm({ ... }))) return;` 처럼 부른다.
 */
export function useConfirm() {
  const [req, setReq] = useState<Request | null>(null);
  const pending = useRef<Request | null>(null);

  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        pending.current?.resolve(false);
        const next = { ...options, resolve };
        pending.current = next;
        setReq(next);
      }),
    [],
  );

  // 화면이 사라질 때 기다리던 확인은 취소로 끝낸다.
  useEffect(() => () => pending.current?.resolve(false), []);

  const close = (ok: boolean) => {
    const current = pending.current;
    pending.current = null;
    setReq(null);
    current?.resolve(ok);
  };

  return { confirm, dialog: req ? <ConfirmDialog {...req} onClose={close} /> : null };
}

function ConfirmDialog({ title, message, confirmLabel = "확인", cancelLabel = "취소", tone = "default", onClose }: ConfirmOptions & { onClose: (ok: boolean) => void }) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const danger = tone === "danger";

  useEffect(() => {
    // 닫으면 열기 전에 있던 곳으로 포커스를 돌려보낸다.
    const before = document.activeElement as HTMLElement | null;
    return () => before?.focus?.();
  }, []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose(false);
    } else if (e.key === "Tab") {
      // 두 버튼 사이에서만 포커스가 돈다.
      const buttons = root.current?.querySelectorAll<HTMLButtonElement>("button");
      if (!buttons?.length) return;
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 print:hidden" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(false); }}>
      <div
        ref={root}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={message ? `${id}-message` : undefined}
        onKeyDown={onKeyDown}
        className="w-full max-w-[420px] space-y-3 rounded-2xl border border-line bg-surface p-6 shadow-xl"
      >
        <h2 id={`${id}-title`} className="text-lg font-bold text-ink">{title}</h2>
        {message ? <div id={`${id}-message`} className="whitespace-pre-line text-sm leading-6 text-muted">{message}</div> : null}
        <div className="flex gap-2 pt-2">
          <Button autoFocus={danger} className="flex-1" onClick={() => onClose(false)}>{cancelLabel}</Button>
          <Button
            autoFocus={!danger}
            variant="primary"
            className={`flex-1 ${danger ? "!border-danger !bg-danger hover:!opacity-90" : ""}`}
            onClick={() => onClose(true)}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
