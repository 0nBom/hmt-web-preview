import { AppShell } from "@/components/layout/AppShell";
import { InboxAccess } from "./InboxAccess";

export default function ReferralLayout({ children }: { children: React.ReactNode }) {
  return <AppShell><InboxAccess>{children}</InboxAccess></AppShell>;
}
