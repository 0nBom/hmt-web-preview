"use client";

import { useEffect, useState } from "react";
import { getAccounts, listAllAccounts } from "@/lib/api/endpoints";

/**
 * 참석자 표시용 이름표(user_id → 이름·아이디). 계정 목록은 학교 관리자만 볼 수 있어서,
 * 못 읽으면 빈 표로 두고 화면은 짧은 번호로 대신 보여 준다.
 */
export function useStaffNames() {
  const [names, setNames] = useState<Record<string, string>>({});
  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => {
      listAllAccounts((after) => getAccounts({ after, limit: 100 }))
        .then(({ accounts }) => {
          if (alive) setNames(Object.fromEntries(accounts.map((a) => [a.user_id, a.name ?? a.login_id])));
        })
        .catch(() => undefined);
    }, 0);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, []);
  return (userId: string) => names[userId] ?? `교직원 ${userId.slice(0, 4)}`;
}
