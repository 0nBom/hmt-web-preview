import { AppShell } from "@/components/layout/AppShell";
import { MyProfileView } from "@/components/account/MyProfileView";

export const metadata = { title: "내 정보 · 학생맞춤통합지원" };

export default function AccountPage() {
  return (
    <AppShell>
      <MyProfileView />
    </AppShell>
  );
}
