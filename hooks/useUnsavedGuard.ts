"use client";

import { useEffect } from "react";

/**
 * 저장되지 않은 내용이 있을 때 새로고침·탭 닫기·주소 직접 이동 전에 브라우저 확인창을 띄운다.
 * 사이트 안 링크 이동(next/link)은 브라우저 이벤트가 아니라서 막지 못한다.
 */
export function useUnsavedGuard(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);
}
