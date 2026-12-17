"use client";

import { usePathname } from "next/navigation";

/**
 * 감지 통계·사례회의 화면은 학교 관리자(/school)와 관리자(/support) 양쪽에서 쓴다.
 * 어느 쪽에서 들어왔는지는 현재 경로로 알아내서, 이동해도 같은 사이드바가 유지되게 한다.
 */
export function useSupportPaths() {
  const base = usePathname().startsWith("/school") ? "/school" : "/support";
  return {
    detections: base === "/school" ? "/school/stats" : "/support/detections",
    meetings: base === "/school" ? "/school/stats#meetings" : "/support/meetings",
    meeting: (id: string) => `${base}/meetings/${encodeURIComponent(id)}`,
    session: (id: string) => `${base}/meetings/${encodeURIComponent(id)}/session`,
  };
}
