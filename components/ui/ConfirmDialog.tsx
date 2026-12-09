"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";

/** 되돌릴 수 없는 작업을 한 번 더 확인하는 모달. 취소·바깥 클릭·Esc는 모두 닫기이고, 진행 중에는 닫히지 않는다. */
export function ConfirmDialog({
  open, title, children, confirmLabel, busy = false, error = null, onConfirm, onClose,
}: {
  open: boolean;
  title: string;
  children?: ReactNode;
  confirmLabel: string;
  busy?: boolean;
  /** 실패 메시지(있으면 모달 안에 보여 준다) */
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="confirm-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
      className="m-auto w-[calc(100%-32px)] max-w-sm rounded-2xl border border-line bg-surface p-0 text-ink backdrop:bg-black/40"
    >
      {open ? (
        <div className="space-y-4 p-5">
          <h2 id="confirm-title" className="text-base font-bold">{title}</h2>
          {children ? <div className="text-[13px] leading-5 text-ink-2">{children}</div> : null}
          {error ? <p role="alert" className="text-xs font-semibold text-danger">{error}</p> : null}
          <div className="flex justify-end gap-2">
            <Button size="sm" disabled={busy} onClick={onClose}>취소</Button>
            <Button size="sm" variant="dark" disabled={busy} onClick={onConfirm} className="!border-danger !bg-danger hover:!bg-danger">
              {busy ? "삭제 중…" : confirmLabel}
            </Button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
