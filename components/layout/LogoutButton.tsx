"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { resetAccess } from "@/lib/api/access";
import { clearQueryCache } from "@/lib/query/client";
import { logout } from "@/lib/api/endpoints";

/** 서버 세션을 끝내고 로그인 화면으로 간다. 세션이 이미 없거나 요청이 실패해도 화면은 로그인으로 보낸다. */
export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await logout();
        } catch {
          // 이미 로그아웃된 경우도 같은 결과라서 무시한다.
        }
        resetAccess();
        clearQueryCache();
        router.replace("/login");
      }}
      className="flex h-11 w-full items-center gap-2.5 rounded-[10px] px-3 text-sm leading-5 text-muted hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50"
    >
      <LogOut aria-hidden className="size-[18px] shrink-0" />
      로그아웃
    </button>
  );
}
