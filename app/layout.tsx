import type { Metadata } from "next";
import { IBM_Plex_Sans_KR } from "next/font/google";
import "./globals.css";
import { ReauthModal } from "@/components/auth/ReauthModal";
import { Toaster } from "@/components/ui/Toaster";

const plex = IBM_Plex_Sans_KR({
  variable: "--font-plex",
  weight: ["400", "600", "700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "학생맞춤통합지원 플랫폼",
  description: "학맞통 로컬 명렬표 등록",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${plex.variable} h-full antialiased`}>
      <body className="min-h-full">
        {children}
        <ReauthModal />
        <Toaster />
      </body>
    </html>
  );
}
