import { AppShell } from "@/components/layout/AppShell";
import { AppConnectView } from "@/components/app/AppConnectView";

export const metadata = { title: "앱 연결 · 학생맞춤통합지원" };

export default function AppConnectPage() {
  return (
    <AppShell>
      <AppConnectView />
    </AppShell>
  );
}
