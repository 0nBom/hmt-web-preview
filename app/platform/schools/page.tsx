import { AppShell } from "@/components/layout/AppShell";
import { SchoolRegistryView } from "@/components/platform/SchoolRegistryView";

export const metadata = { title: "학교 추가 · 학생맞춤통합지원" };

export default function SchoolRegistryPage() {
  return (
    <AppShell>
      <SchoolRegistryView />
    </AppShell>
  );
}
