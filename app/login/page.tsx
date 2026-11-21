import { Suspense } from "react";
import { LoginView } from "@/components/auth/LoginView";

export const metadata = { title: "로그인 · 학생맞춤통합지원" };

export default function LoginPage() {
  return (
    <Suspense fallback={<p role="status" className="py-24 text-center text-sm text-muted">불러오는 중이에요…</p>}>
      <LoginView />
    </Suspense>
  );
}
