"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { TextField } from "@/components/ui/TextField";
import type { LoginRequest } from "@/lib/api/types";
import type { DescribedError } from "@/lib/api/errors";

/**
 * 세션이 없을 때 보이는 로그인 폼(POST /api/auth/login). 아이디·비밀번호만 보내고,
 * 패스키 등 추가 인증은 이 화면에서 다루지 않는다. 비밀번호는 요청 직후 화면 상태에서 비운다.
 */
export function SessionPanel({
  busy,
  error,
  onStart,
}: {
  busy: boolean;
  error: DescribedError | null;
  onStart: (input: LoginRequest) => Promise<void> | void;
}) {
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const found: Record<string, string> = {};
    if (!loginId.trim()) found.loginId = "아이디를 입력해 주세요.";
    if (!password) found.password = "비밀번호를 입력해 주세요.";
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const input = { login_id: loginId.trim(), password };
    setPassword("");
    await onStart(input);
  }

  return (
    <Card className="mx-auto w-full max-w-[520px] p-[22px]">
      <h2 className="text-lg font-bold text-ink">로그인이 필요해요</h2>
      <p className="mt-1 text-[13px] leading-5 text-muted">
        담당 학생 목록은 로그인한 세션에서만 열려요. 학교에서 발급받은 아이디와 비밀번호로 로그인해 주세요.
      </p>
      <div className="mt-4">
        <Notice title="추가 인증">패스키 등 추가 인증이 필요하면 로그인 뒤에 안내돼요.</Notice>
      </div>
      <form noValidate onSubmit={submit} className="mt-4 space-y-4">
        <TextField id="login-id" label="아이디" value={loginId} maxLength={80} autoComplete="username"
          onChange={(e) => setLoginId(e.target.value)} error={errors.loginId} disabled={busy} />
        <TextField id="login-password" label="비밀번호" type="password" value={password} maxLength={200}
          autoComplete="current-password" onChange={(e) => setPassword(e.target.value)} error={errors.password} disabled={busy} />
        {error ? <Notice tone="error" title={error.title}>{error.message}</Notice> : null}
        <Button type="submit" variant="primary" className="w-full" disabled={busy}>
          {busy ? "로그인하는 중…" : "로그인"}
        </Button>
      </form>
    </Card>
  );
}
