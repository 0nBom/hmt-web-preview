"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { TextField } from "@/components/ui/TextField";
import { resetAccess } from "@/lib/api/access";
import { clearQueryCache } from "@/lib/query/client";
import { getSecurityActionOptions, verifySecurityAction } from "@/lib/api/endpoints";
import { describeError, type DescribedError } from "@/lib/api/errors";
import { authenticate, describeWebAuthnError, passkeySupported } from "@/lib/api/webauthn";
import { newPasswordProblem, PASSWORD_HINT } from "@/lib/auth/passwordRules";
import { toast } from "@/lib/ui/toast";

const UNSUPPORTED: DescribedError = {
  title: "이 브라우저에서는 패스키를 쓸 수 없어요",
  message: "비밀번호를 바꾸려면 패스키 확인이 필요해요. https 또는 localhost 주소에서 패스키를 지원하는 브라우저로 열어 주세요.",
};

/**
 * 비밀번호 변경: 현재·새 비밀번호를 보내 패스키 챌린지를 받고(`/api/security/actions/options`),
 * 패스키로 확인한 결과를 보내면(`/verify`) 바뀐다. 바뀌면 서버가 모든 세션을 끝내므로 로그인 화면으로 보낸다.
 * 비밀번호는 요청에만 쓰고 저장하지 않는다.
 */
export function ChangePasswordCard() {
  const router = useRouter();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<DescribedError | null>(null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (lock.current) return;
    const found: Record<string, string> = {};
    if (!current) found.current = "현재 비밀번호를 입력해 주세요.";
    const problem = newPasswordProblem(next);
    if (problem) found.next = problem;
    else if (next === current) found.next = "현재 비밀번호와 다른 비밀번호로 정해 주세요.";
    if (confirm !== next) found.confirm = "새 비밀번호가 서로 달라요.";
    setErrors(found);
    setError(null);
    if (Object.keys(found).length) return;
    if (!passkeySupported()) return setError(UNSUPPORTED);

    lock.current = true;
    setBusy(true);
    try {
      const options = await getSecurityActionOptions({ action: "PASSWORD_CHANGE", current_password: current, new_password: next });
      await verifySecurityAction(await authenticate(options));
      setCurrent("");
      setNext("");
      setConfirm("");
      resetAccess();
      clearQueryCache();
      toast.success("비밀번호를 바꿨어요", "보안을 위해 모든 기기에서 로그아웃됐어요. 새 비밀번호로 다시 로그인해 주세요.");
      router.replace("/login");
    } catch (err) {
      setError(
        describeWebAuthnError(err) ??
          describeError(err, { INVALID_LOGIN: { title: "현재 비밀번호가 맞지 않아요", message: "다시 확인한 뒤 입력해 주세요." } }),
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader title="비밀번호 바꾸기" />
      <form noValidate onSubmit={submit} className="space-y-4 px-4 pb-4">
        <TextField id="pw-current" label="현재 비밀번호" type="password" autoComplete="current-password" value={current}
          maxLength={128} onChange={(e) => setCurrent(e.target.value)} error={errors.current} disabled={busy} />
        <TextField id="pw-new" label="새 비밀번호" type="password" autoComplete="new-password" value={next}
          hint={PASSWORD_HINT} onChange={(e) => setNext(e.target.value)} error={errors.next} disabled={busy} />
        <TextField id="pw-confirm" label="새 비밀번호 확인" type="password" autoComplete="new-password" value={confirm}
          onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} disabled={busy} />
        <Notice title="패스키로 한 번 더 확인해요">버튼을 누르면 패스키(지문·얼굴·PIN) 확인 창이 떠요. 바꾼 뒤에는 모든 기기에서 로그아웃돼요.</Notice>
        {error ? <Notice tone="error" title={error.title}>{error.message}</Notice> : null}
        <Button type="submit" variant="primary" disabled={busy}>{busy ? "확인하는 중…" : "패스키로 확인하고 비밀번호 바꾸기"}</Button>
      </form>
    </Card>
  );
}
