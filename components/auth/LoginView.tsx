"use client";

import { newPasswordProblem, PASSWORD_HINT } from "@/lib/auth/passwordRules";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { TextField } from "@/components/ui/TextField";
import { useLogin } from "@/hooks/useLogin";
import { destinationAfterLogin } from "@/lib/api/home";
import { resetAccess } from "@/lib/api/access";
import { clearQueryCache } from "@/lib/query/client";

type Mode = "login" | "activate";

/** 로그인은 통과했지만 모바일 앱에서 마쳐야 할 일이 남은 경우의 안내 */
const DEVICE_TEXT: Record<string, { title: string; message: string }> = {
  REGISTER_APP_DEVICE: {
    title: "앱에서 기기를 등록해 주세요",
    message: "이 계정은 모바일 앱에서 기기를 먼저 등록해야 데이터를 볼 수 있어요. 웹에서는 등록할 수 없어요.",
  },
  VERIFY_APP_DEVICE: {
    title: "앱에서 기기 확인이 필요해요",
    message: "이 로그인은 등록된 모바일 앱에서 기기 키 확인을 마쳐야 완료돼요. 앱에서 확인한 뒤 다시 열어 주세요.",
  },
  REGISTER_DEVICE: {
    title: "기기를 등록해 주세요",
    message: "이 계정은 기기 등록이 필요해요. 학교 관리자에게 문의해 주세요.",
  },
};

/** 로그인 뒤 돌아갈 곳. 같은 사이트 안의 경로만 허용한다(열린 리다이렉트 방지). */
function safeNext(value: string | null): string {
  // 일부 브라우저는 `/\`를 `//`처럼 해석하므로 백슬래시와 제어 문자가 든 값은 받지 않는다.
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/login")) return "/";
  return /[\\\u0000-\u001f\u007f]/.test(value) ? "/" : value;
}

const DEVICE_FALLBACK = { title: "앱에서 마쳐야 할 일이 있어요", message: "로그인을 마치려면 모바일 앱에서 확인이 필요해요. 로그아웃한 뒤 다시 시도하거나 학교 관리자에게 문의해 주세요." };

export function LoginView() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const s = useLogin();
  const [mode, setMode] = useState<Mode>("login");
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [confirm, setConfirm] = useState("");
  /** 임시 비밀번호 안내가 뜬 동안만 메모리에 둔다(화면·저장소에 남기지 않는다). */
  const tempPassword = useRef("");
  const [newPassword, setNewPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const resume = s.resume;
  useEffect(() => {
    // 새로고침해도 진행 중이던 로그인(패스키 단계 등)을 이어서 한다. 화면이 닫히면 요청을 취소한다.
    const controller = new AbortController();
    void resume(controller.signal);
    return () => controller.abort();
  }, [resume]);


  useEffect(() => {
    if (s.step === "done") {
      resetAccess();
      clearQueryCache();
      // 세션이 끊기기 전에 보던 화면이 이 계정에 맞지 않으면(교육청 담당이 학생 명단 주소로 오는 경우 등) 계정에 맞는 첫 화면으로 간다.
      let alive = true;
      void destinationAfterLogin(next).then((to) => alive && router.replace(to), () => alive && router.replace(next));
      return () => {
        alive = false;
      };
    }
  }, [s.step, next, router]);

  async function submitLogin(e: React.FormEvent) {
    e.preventDefault();
    const found: Record<string, string> = {};
    if (!loginId.trim()) found.loginId = "아이디를 입력해 주세요.";
    if (!password) found.password = "비밀번호를 입력해 주세요.";
    setErrors(found);
    if (Object.keys(found).length) return;
    const pw = password;
    setPassword("");
    tempPassword.current = pw;
    s.clearPasswordChanged();
    // 임시 비밀번호가 아니라면(바로 다음 단계로 갔다면) 입력값을 메모리에 남기지 않는다.
    if (!(await s.signIn(loginId, pw))) tempPassword.current = "";
  }

  async function submitTempChange(e: React.FormEvent) {
    e.preventDefault();
    const found: Record<string, string> = {};
    const problem = newPasswordProblem(newPassword);
    if (problem) found.newPassword = problem;
    else if (newPassword === tempPassword.current) found.newPassword = "임시 비밀번호와 다른 비밀번호로 정해 주세요.";
    if (confirm !== newPassword) found.confirm = "새 비밀번호가 서로 달라요.";
    setErrors(found);
    if (Object.keys(found).length) return;
    if (await s.changeTemporary({ login_id: loginId, temporary_password: tempPassword.current, new_password: newPassword })) {
      tempPassword.current = "";
      setNewPassword("");
      setConfirm("");
    }
  }

  async function submitActivate(e: React.FormEvent) {
    e.preventDefault();
    const found: Record<string, string> = {};
    if (!loginId.trim()) found.loginId = "발급받은 아이디를 입력해 주세요.";
    if (!code.trim()) found.code = "활성화 코드를 입력해 주세요.";
    const problem = newPasswordProblem(password);
    if (problem) found.password = problem;
    if (confirm !== password) found.confirm = "비밀번호가 서로 달라요.";
    setErrors(found);
    if (Object.keys(found).length) return;
    // 활성화가 끝난 뒤에만 입력값을 비운다. 실패(패스키 창 취소 등)하면 다시 입력하지 않게 남겨 둔다.
    if (await s.activate({ login_id: loginId, activation_code: code.trim(), password })) {
      setPassword("");
      setConfirm("");
      setCode("");
    }
  }

  const switchMode = (m: Mode) => {
    tempPassword.current = "";
    setNewPassword("");
    setConfirm("");
    s.clearPasswordChanged();
    setMode(m);
    setErrors({});
    s.reset();
    s.clearActivated();
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <Card className="w-full max-w-[440px] p-[26px]">
        <h1 className="text-xl font-bold text-ink">학생맞춤통합지원</h1>
        <p className="mt-1 text-[13px] text-muted">학교에서 발급받은 계정으로 로그인해요.</p>

        <div role="tablist" aria-label="로그인 방식" className="mt-5 flex gap-1 rounded-[10px] bg-canvas p-1">
          {([["login", "로그인"], ["activate", "계정 활성화"]] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              disabled={s.busy}
              onClick={() => switchMode(id)}
              className={`h-9 flex-1 rounded-[8px] text-[13px] font-semibold focus-visible:outline-2 focus-visible:outline-brand ${mode === id ? "bg-surface text-ink shadow-sm" : "text-muted"}`}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === "login" && s.step === "password" ? (
          <form noValidate onSubmit={submitLogin} className="mt-5 space-y-4">
            <TextField id="login-id" label="아이디" autoComplete="username" value={loginId} maxLength={80}
              onChange={(e) => setLoginId(e.target.value)} error={errors.loginId} disabled={s.busy} />
            <TextField id="login-password" label="비밀번호" type="password" autoComplete="current-password" value={password}
              maxLength={200} onChange={(e) => setPassword(e.target.value)} error={errors.password} disabled={s.busy} />
            {s.passwordChanged ? <Notice tone="success" title="비밀번호를 바꿨어요">새 비밀번호로 로그인해 주세요.</Notice> : null}
            {s.error ? <Notice tone="error" title={s.error.title}>{s.error.message}</Notice> : null}
            <Button type="submit" variant="primary" className="w-full" disabled={s.busy}>
              {s.busy ? "확인하는 중…" : "로그인"}
            </Button>
            <p className="text-center text-xs text-muted">관리자 비밀번호를 잊으셨나요? <Link href="/password-reset" className="font-semibold underline">비밀번호 찾기</Link></p>
          </form>
        ) : null}

        {mode === "login" && s.step === "changePassword" ? (
          <form noValidate onSubmit={submitTempChange} className="mt-5 space-y-4">
            <Notice tone="warn" title="새 비밀번호를 정해 주세요">
              임시 비밀번호로 로그인했어요. 학교 관리자가 발급한 임시 비밀번호는 한 번만 쓸 수 있어서, 새 비밀번호를 정한 뒤 다시 로그인해야 해요.
            </Notice>
            <TextField id="tmp-new" label="새 비밀번호" type="password" autoComplete="new-password" value={newPassword}
              hint={PASSWORD_HINT} onChange={(e) => setNewPassword(e.target.value)} error={errors.newPassword} disabled={s.busy} />
            <TextField id="tmp-confirm" label="새 비밀번호 확인" type="password" autoComplete="new-password" value={confirm}
              onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} disabled={s.busy} />
            {s.error ? <Notice tone="error" title={s.error.title}>{s.error.message}</Notice> : null}
            <Button type="submit" variant="primary" className="w-full" disabled={s.busy}>
              {s.busy ? "바꾸는 중…" : "비밀번호 바꾸기"}
            </Button>
            <Button className="w-full" disabled={s.busy} onClick={() => { tempPassword.current = ""; setNewPassword(""); setConfirm(""); setErrors({}); s.reset(); }}>
              처음으로
            </Button>
          </form>
        ) : null}

        {mode === "login" && s.step === "passkey" ? (
          <div className="mt-5 space-y-4">
            <Notice title="패스키로 한 번 더 확인해요">비밀번호 확인을 마쳤어요. 이 기기의 패스키(지문·얼굴·PIN)로 로그인을 마쳐 주세요.</Notice>
            {s.needsTransfer ? (
              <Notice tone="warn" title="다른 기기의 로그인 상태를 옮길까요?">
                이미 다른 곳에서 로그인한 계정이에요. 옮기면 그쪽 로그인은 끊겨요.
              </Notice>
            ) : null}
            {s.error ? <Notice tone="error" title={s.error.title}>{s.error.message}</Notice> : null}
            <Button variant="primary" className="w-full" disabled={s.busy} onClick={() => s.passkey(s.needsTransfer)}>
              {s.busy ? "확인하는 중…" : s.needsTransfer ? "옮기고 패스키로 로그인" : "패스키로 로그인"}
            </Button>
            <Button className="w-full" disabled={s.busy} onClick={() => void s.signOut()}>
              처음으로
            </Button>
          </div>
        ) : null}

        {mode === "login" && s.step === "device" ? (
          <div className="mt-5 space-y-4">
            <Notice tone="warn" title={(DEVICE_TEXT[s.deviceNext ?? ""] ?? DEVICE_FALLBACK).title}>
              {(DEVICE_TEXT[s.deviceNext ?? ""] ?? DEVICE_FALLBACK).message}
            </Notice>
            {s.error ? <Notice tone="error" title={s.error.title}>{s.error.message}</Notice> : null}
            <Button className="w-full" disabled={s.busy} onClick={() => void s.signOut()}>
              로그아웃하고 처음으로
            </Button>
          </div>
        ) : null}

        {mode === "activate" ? (
          s.activated ? (
            <div className="mt-5 space-y-4">
              <Notice tone="success" title="계정을 활성화했어요">이제 아이디와 비밀번호로 로그인하고 패스키로 확인해요.</Notice>
              <Button variant="primary" className="w-full" onClick={() => switchMode("login")}>
                로그인하러 가기
              </Button>
            </div>
          ) : (
            <form noValidate onSubmit={submitActivate} className="mt-5 space-y-4">
              <TextField id="act-login-id" label="발급받은 아이디" autoComplete="username" value={loginId} maxLength={80}
                onChange={(e) => setLoginId(e.target.value)} error={errors.loginId} disabled={s.busy} />
              <TextField id="act-code" label="활성화 코드" autoComplete="off" value={code} maxLength={100}
                onChange={(e) => setCode(e.target.value)} error={errors.code} disabled={s.busy} hint="일회용이고 발급 후 잠시 동안만 쓸 수 있어요." />
              <TextField id="act-password" label="정할 비밀번호" type="password" autoComplete="new-password" value={password}
                hint={PASSWORD_HINT} onChange={(e) => setPassword(e.target.value)} error={errors.password} disabled={s.busy} />
              <TextField id="act-confirm" label="비밀번호 확인" type="password" autoComplete="new-password" value={confirm}
                onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} disabled={s.busy} />
              <Notice title="이어서 패스키를 등록해요">버튼을 누르면 이 기기에 패스키를 만들어요.</Notice>
              {s.error ? <Notice tone="error" title={s.error.title}>{s.error.message}</Notice> : null}
              <Button type="submit" variant="primary" className="w-full" disabled={s.busy}>
                {s.busy ? "활성화하는 중…" : "패스키를 만들고 활성화"}
              </Button>
            </form>
          )
        ) : null}
      </Card>
    </main>
  );
}
