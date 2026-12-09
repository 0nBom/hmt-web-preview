"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { flushSync } from "react-dom";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { loadAccess } from "@/lib/api/access";
import { loadPiKey } from "@/lib/roster/secure";
import { ExactLookup } from "./ExactLookup";
import { RosterTemplateDownload } from "./RosterTemplateDownload";
import { StudentRosterView } from "./StudentRosterView";

export function SecureRosterWorkspace() {
  const [key, setKey] = useState<CryptoKey | null>(null);
  const [status, setStatus] = useState("교내 명단 연결을 확인하고 있어요.");
  const [visible, setVisible] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [mode, setMode] = useState<"upload" | "lookup">("upload");
  // Cache Components hides old routes with Activity instead of discarding their state.
  useLayoutEffect(() => () => { setVisible(false); setKey(null); }, []);
  useEffect(() => {
    let active = true;
    // Drop the entire private subtree before a backgrounded page can be frozen.
    const hide = () => flushSync(() => setVisible(false));
    const sync = () => { if (document.hidden) hide(); else setVisible(true); };
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", sync);
    void (async () => {
      if (!(await loadAccess()).schoolAdmin) {
        if (active) setStatus("학교 관리자 권한이 필요해요.");
        return;
      }
      if (active) setAdmin(true);
      const pin = await loadPiKey();
      if (active) { setKey(pin); setVisible(!document.hidden); }
    })().catch(() => { if (active) setStatus("보안 연결을 사용할 수 없어요. HTTPS 연결과 학교 공개 키 설정을 관리자에게 확인해 주세요."); });
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", sync);
    };
  }, []);
  return <>
    <PageHeader title="학생 명단 등록·조회" description="명렬표 등록과 학생 한 명의 이름·사진 조회는 학교 안에서 처리해요." />
    {!key ? <><Notice title="보안 연결">{status}</Notice>{admin ? <RosterTemplateDownload /> : null}</> : visible ? <>
      <div className="flex gap-2" aria-label="명단 작업" role="group">
        {([['upload', '명렬표 등록'], ['lookup', '학생 한 명 조회']] as const).map(([value, label]) =>
          <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)} className="rounded-lg border border-line px-4 py-2 text-sm font-semibold aria-pressed:bg-brand aria-pressed:text-white">{label}</button>)}
      </div>
      {mode === "upload" ? <><RosterTemplateDownload /><StudentRosterView piKey={key} /></> : <ExactLookup piKey={key} />}
    </> : null}
  </>;
}
