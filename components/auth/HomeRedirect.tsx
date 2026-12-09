"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { loadAccess } from "@/lib/api/access";
import { getManagedSchools } from "@/lib/api/endpoints";

/** 로그인 뒤 처음 열리는 곳. 계정이 가진 권한에 맞는 첫 화면으로 보낸다. 학생 기록을 볼 수 없는 일반 교직원은 관찰 기록하기로, 확인하지 못하면 학생 명단으로 간다. */
export function HomeRedirect() {
  const router = useRouter();
  useEffect(() => {
    let alive = true;
    loadAccess().then(async (a) => {
      // 로그인이 필요하면 HTTP 계층이 로그인 화면으로 보내는 중이라 여기서는 이동하지 않는다.
      if (!alive || a.unauthenticated) return;
      // 교육청 담당인데 관할 학교가 없으면 계정 화면에는 할 일이 없어서 학교 추가로 보낸다. 확인하지 못하면 계정 화면으로 간다.
      const noSchools = a.educationAdmin && !a.schoolAdmin ? await getManagedSchools().then((r) => r.schools.length === 0, () => false) : false;
      if (!alive) return;
      router.replace(
        a.schoolAdmin
          ? "/school/stats"
          : a.educationAdmin
            ? noSchools ? "/platform/schools" : "/platform/admin-accounts"
            : a.role !== null && a.recordScope === "NONE"
              ? "/record"
              : "/students",
      );
    });
    return () => {
      alive = false;
    };
  }, [router]);
  return <p role="status" className="py-24 text-center text-sm text-muted">화면을 불러오는 중이에요…</p>;
}
