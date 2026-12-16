"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Notice } from "@/components/ui/Notice";
import { TextField } from "@/components/ui/TextField";
import { getStaffProfile, issueTemporaryPassword, updateStaffProfile } from "@/lib/api/endpoints";
import { describeError } from "@/lib/api/errors";
import type { Profile, DashboardAccount } from "@/lib/api/types";
import type { StaffAccount } from "@/lib/school/types";

export function StaffProfileEditor({ account, onUpdated }: { account: StaffAccount; onUpdated: () => void }) {
  const [profile, setProfile] = useState<(Profile & DashboardAccount) | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [issued, setIssued] = useState<Awaited<ReturnType<typeof issueTemporaryPassword>> | null>(null);
  const { confirm, dialog } = useConfirm();

  useEffect(() => {
    const controller = new AbortController();
    void getStaffProfile(account.user_id, controller.signal).then(setProfile, (e) => {
      if (!controller.signal.aborted) setError(describeError(e).message);
    });
    return () => controller.abort();
  }, [account.user_id]);

  useEffect(() => {
    if (!issued) return;
    const timeout = window.setTimeout(() => setIssued(null), issued.expires_in * 1000);
    return () => window.clearTimeout(timeout);
  }, [issued]);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!profile || busy) return;
    setError("");
    setBusy(true);
    setSaved(false);
    try {
      const result = await updateStaffProfile(account.user_id, {
        name: (profile.name ?? "").trim(), email: (profile.email ?? "").trim(), phone: profile.phone ?? "",
      });
      setProfile(result);
      setSaved(true);
      onUpdated();
    } catch (e) {
      setError(describeError(e).message);
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    if (busy || !(await confirm({
      title: "임시 비밀번호를 발급할까요?",
      message: `${account.login_id} 계정의 기존 비밀번호와 로그인 세션이 즉시 만료됩니다. 등록한 패스키와 기기는 유지됩니다.`,
      tone: "danger", confirmLabel: "발급하기",
    }))) return;
    setError("");
    setSaved(false);
    setBusy(true);
    try {
      setIssued(await issueTemporaryPassword(account.user_id));
    } catch (e) {
      setError(describeError(e).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mb-3 space-y-3 rounded-xl border border-line-soft bg-surface p-4 text-sm">
      <h3 className="font-bold text-ink">계정 정보</h3>
      {profile?.admin_origin ? (
        <p className="break-all">{profile.name || "미등록"} · {profile.email || "미등록"} · {profile.phone || "미등록"}</p>
      ) : profile ? (
        <form onSubmit={save} autoComplete="off" onChange={() => setSaved(false)}
          className="grid gap-3 md:grid-cols-[1fr_1.5fr_1fr_auto] md:items-end">
          <TextField id="edit-staff-name" label="이름" required maxLength={50} pattern=".*\S.*"
            value={profile.name ?? ""} onChange={(e) => setProfile({ ...profile, name: e.target.value })} disabled={busy} />
          <TextField id="edit-staff-email" label="이메일" required type="email" maxLength={254}
            value={profile.email ?? ""} onChange={(e) => setProfile({ ...profile, email: e.target.value })} disabled={busy} />
          <TextField id="edit-staff-phone" label="휴대전화" required type="tel" inputMode="tel" pattern="010[0-9]{8}"
            title="010으로 시작하는 휴대전화 번호 11자리를 입력해 주세요." placeholder="01012345678"
            value={profile.phone ?? ""} disabled={busy}
            onChange={(e) => setProfile({ ...profile, phone: e.target.value.replace(/[- ]/g, "") })} />
          <Button variant="primary" disabled={busy} type="submit">변경 저장</Button>
        </form>
      ) : !error ? <p role="status">불러오는 중…</p> : null}
      {saved && <p role="status">계정 정보를 저장했어요.</p>}
      {error && <p role="alert" className="text-danger">{error}</p>}
      {account.state === "ACTIVE" && !profile?.admin_origin && (issued ? (
        <Notice title="임시 비밀번호를 발급했어요">
          <code className="my-2 block select-all break-all font-mono text-base">{issued.temporary_password}</code>
          발급 후 {issued.expires_in / 60}분 이내에 한 번만 쓸 수 있어요. 본인에게만 전달해 주세요.
          이 화면을 닫으면 다시 볼 수 없어요.
          <Button className="ml-2" size="sm" onClick={() => setIssued(null)}>닫기</Button>
        </Notice>
      ) : (
        <Button size="sm" disabled={busy || !profile} onClick={resetPassword}>임시 비밀번호 발급</Button>
      ))}
      {dialog}
    </section>
  );
}
