import { AppShell } from "@/components/layout/AppShell";
import { RolePermissionsView } from "@/components/school/RolePermissionsView";

export const metadata = { title: "직무별 권한 · 학생맞춤통합지원" };

export default function RolePermissionsPage() {
  return (
    <AppShell>
      <RolePermissionsView />
    </AppShell>
  );
}
