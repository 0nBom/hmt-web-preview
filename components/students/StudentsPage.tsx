"use client";

import { useEffect, useState } from "react";
import { loadAccess } from "@/lib/api/access";
import { StudentRosterView } from "@/components/roster/StudentRosterView";
import { StudentsView } from "./StudentsView";

/** 학생 명단과 명단 올리기를 한 화면에 둔다. 명단 올리기는 학교 관리자에게만 보인다. */
export function StudentsPage() {
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    let alive = true;
    loadAccess().then((a) => alive && setAdmin(a.schoolAdmin));
    return () => {
      alive = false;
    };
  }, []);
  return (
    <>
      <StudentsView />
      {admin ? <div className="mt-8 space-y-4"><StudentRosterView embedded /></div> : null}
    </>
  );
}
