"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { loadAccess } from "@/lib/api/access";
import { homePathFor } from "@/lib/api/home";

/** 로그인 뒤 처음 열리는 곳. 계정이 가진 권한에 맞는 첫 화면으로 보낸다. 학생 기록을 볼 수 없는 일반 교직원은 관찰 기록하기로, 확인하지 못하면 학생 명단으로 간다. */
export function HomeRedirect() {
  const router = useRouter();
  useEffect(() => {
    let alive = true;
    loadAccess().then(async (a) => {
      // 로그인이 필요하면 HTTP 계층이 로그인 화면으로 보내는 중이라 여기서는 이동하지 않는다.
      if (!alive || a.unauthenticated) return;
      const to = await homePathFor(a);
      if (alive) router.replace(to);
    });
    return () => {
      alive = false;
    };
  }, [router]);
  return <p role="status" className="py-24 text-center text-sm text-muted">화면을 불러오는 중이에요…</p>;
}
