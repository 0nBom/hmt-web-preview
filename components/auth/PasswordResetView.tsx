"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { TextField } from "@/components/ui/TextField";
import { getPasswordResetOptions, verifyPasswordReset } from "@/lib/api/endpoints";
import { describeError, type DescribedError } from "@/lib/api/errors";
import { authenticate, describeWebAuthnError, passkeySupported } from "@/lib/api/webauthn";
import { newPasswordProblem, PASSWORD_HINT } from "@/lib/auth/passwordRules";

/**
 * 관리자(학교 관리자·교육청 담당) 비밀번호 찾기: 아이디와 새 비밀번호를 받고, 등록한 패스키로 본인을 확인해 바꾼다.
 * 로그인 세션은 필요 없다. 새 비밀번호는 요청에만 쓰고 저장하지 않는다. 일반 교직원은 학교 관리자에게 초기화를 요청한다.
 */
export function PasswordResetView() {
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DescribedError | null>(null);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const next: Record<string, string> = {};
    if (!loginId.trim()) next.loginId = "아이디를 입력해 주세요.";
    const problem = newPasswordProblem(password);
    if (problem) next.password = problem;
    if (confirm !== password) next.confirm = "새 비밀번호가 서로 달라요.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    if (!passkeySupported()) {
      setError({ title: "이 브라우저에서는 패스키를 쓸 수 없어요", message: "패스키를 지원하는 브라우저에서 서비스 주소로 열어 주세요." });
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const options = await getPasswordResetOptions(loginId.trim());
      const assertion = await authenticate(options);
      await verifyPasswordReset({ ...assertion, new_password: password });
      setPassword("");
      setConfirm("");
      setDone(true);
    } catch (err) {
      // 취소·만료(2분)·서명 오류는 모두 같은 안내로 처리하고 처음부터 다시 하게 한다.
      setError(describeWebAuthnError(err) ?? describeError(err, { INVALID_CREDENTIAL: { title: "본인 확인에 실패했어요", message: "시간이 지났거나 등록한 패스키가 아니에요. 아이디를 확인하고 처음부터 다시 시도해 주세요." } }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <Card className="w-full max-w-[440px] p-[26px]">
        <h1 className="text-xl font-bold text-ink">비밀번호 찾기</h1>
        <p className="mt-1 text-[13px] text-muted">학교 관리자와 교육청 담당자는 등록한 패스키로 본인을 확인한 뒤 새 비밀번호를 정할 수 있어요. 일반 교직원은 학교 관리자에게 초기화를 요청해 주세요.</p>
        {done ? (
          <div className="mt-5 space-y-4">
            <Notice tone="success" title="비밀번호를 바꿨어요">기존 로그인은 모두 끊겼어요. 새 비밀번호로 다시 로그인해 주세요.</Notice>
            <Link href="/login" className="flex h-10 items-center justify-center rounded-[10px] bg-brand text-sm font-semibold text-white">로그인으로 가기</Link>
          </div>
        ) : (
          <form noValidate onSubmit={submit} className="mt-5 space-y-4">
            <TextField id="reset-login-id" label="아이디" autoComplete="username" value={loginId} maxLength={80} onChange={(e) => setLoginId(e.target.value)} error={errors.loginId} disabled={busy} />
            <TextField id="reset-password" label="새 비밀번호" type="password" autoComplete="new-password" value={password} maxLength={200} onChange={(e) => setPassword(e.target.value)} error={errors.password} hint={PASSWORD_HINT} disabled={busy} />
            <TextField id="reset-confirm" label="새 비밀번호 확인" type="password" autoComplete="new-password" value={confirm} maxLength={200} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} disabled={busy} />
            {error ? <Notice tone="error" title={error.title}>{error.message}</Notice> : null}
            <Button type="submit" variant="primary" className="w-full" disabled={busy}>{busy ? "확인하는 중…" : "패스키로 확인하고 바꾸기"}</Button>
            <p className="text-center text-xs text-muted">패스키 확인은 2분 안에 마쳐야 해요. <Link href="/login" className="font-semibold underline">로그인으로 돌아가기</Link></p>
          </form>
        )}
      </Card>
    </main>
  );
}
