import { AppShell } from "@/components/layout/AppShell";
import { StaffView } from "@/components/iam/StaffView";

export const metadata = { title: "교직원 계정 · 학생맞춤통합지원" };

export default function StaffPage() {
  return (
    <AppShell variant="schoolAdmin" active="교직원 계정">
      <StaffView />
    </AppShell>
  );
}
