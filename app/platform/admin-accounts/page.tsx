import { AppShell } from "@/components/layout/AppShell";
import { AdminAccountsView } from "@/components/platform/AdminAccountsView";

export const metadata = { title: "학교 관리자 계정 · 학생맞춤통합지원" };

export default function AdminAccountsPage() {
  return (
    <AppShell variant="platformAdmin" active="학교 관리자 계정">
      <AdminAccountsView />
    </AppShell>
  );
}
