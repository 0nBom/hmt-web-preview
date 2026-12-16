"use client";

import { UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { getMe } from "@/lib/api/endpoints";
import { describeError } from "@/lib/api/errors";
import type { Me } from "@/lib/api/types";

export function MyProfile() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog"
        className="flex h-11 w-full items-center gap-2.5 rounded-[10px] px-3 text-sm text-ink hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand">
        <UserRound aria-hidden className="size-[18px] shrink-0" />
        내 정보
      </button>
      {open && <ProfileDialog onClose={() => setOpen(false)} />}
    </>
  );
}

function ProfileDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    dialog.current?.showModal();
    void getMe(controller.signal).then(setMe, (e) => {
      if (!controller.signal.aborted) setError(describeError(e).message);
    });
    return () => controller.abort();
  }, []);
  return (
    <dialog ref={dialog} onClose={onClose} aria-label="내 정보"
      className="m-auto w-[calc(100%_-_2rem)] max-w-sm rounded-2xl bg-surface p-6 text-ink shadow-xl backdrop:bg-black/40">
      <h2 className="text-lg font-bold">내 정보</h2>
      {me ? (
        <dl className="my-5 grid grid-cols-[5rem_1fr] gap-y-3 text-sm">
          <dt className="text-muted">아이디</dt><dd className="break-all">{me.login_id}</dd>
          <dt className="text-muted">이름</dt><dd className="break-all">{me.name || "미등록"}</dd>
          <dt className="text-muted">이메일</dt><dd className="break-all">{me.email || "미등록"}</dd>
          <dt className="text-muted">휴대전화</dt><dd>{me.phone || "미등록"}</dd>
        </dl>
      ) : <p role="status" className="my-5 text-sm">{error || "불러오는 중…"}</p>}
      <Button className="w-full" onClick={() => dialog.current?.close()}>닫기</Button>
    </dialog>
  );
}
