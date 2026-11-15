import { AppShell } from "@/components/layout/AppShell";
import { RolesView } from "@/components/iam/RolesView";

export const metadata = { title: "역할·권한 · 학생맞춤통합지원" };

export default function RolesPage() {
  return (
    <AppShell variant="schoolAdmin" active="역할·권한">
      <RolesView />
    </AppShell>
  );
}
