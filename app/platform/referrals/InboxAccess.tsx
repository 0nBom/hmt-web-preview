"use client";

import { useEffect, useState, type ReactNode } from "react";
import { loadAccess, type Access } from "@/lib/api/access";
import { Button } from "@/components/ui/Button";

export function InboxAccess({ children }: { children: ReactNode }) {
  const [access, setAccess] = useState<Access | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    loadAccess().then((result) => { if (active) setAccess(result); });
    return () => { active = false; };
  }, [attempt]);

  if (!access) return <p role="status">교육청 담당 권한을 확인하고 있어요…</p>;
  if (access.educationAdmin) return children;
  if (access.unknown) return <div role="alert" className="space-y-2"><p>권한을 확인하지 못했어요.</p><Button onClick={() => { setAccess(null); setAttempt((n) => n + 1); }}>다시 확인</Button></div>;
  return <p role="alert">{access.deviceRequired ? "앱 기기 등록 후 다시 열어 주세요." : access.unauthenticated ? "로그인이 필요해요." : "교육청 담당 계정만 의뢰함을 열람할 수 있어요."}</p>;
}
