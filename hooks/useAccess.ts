"use client";

import { useEffect, useState } from "react";
import { loadAccess, type Access } from "@/lib/api/access";

/** 로그인한 계정의 권한. 확인하기 전에는 null이다(권한이 필요한 동작은 확인된 뒤에만 보인다). */
export function useAccess(): Access | null {
  const [access, setAccess] = useState<Access | null>(null);
  useEffect(() => {
    let alive = true;
    void loadAccess().then((a) => alive && setAccess(a));
    return () => { alive = false; };
  }, []);
  return access;
}
