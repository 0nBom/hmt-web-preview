import type { Metadata } from "next";
import { IBM_Plex_Sans_KR } from "next/font/google";
import "./globals.css";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { ReauthModal } from "@/components/auth/ReauthModal";
import { Toaster } from "@/components/ui/Toaster";

const plex = IBM_Plex_Sans_KR({
  variable: "--font-plex",
  weight: ["400", "600", "700"],
  subsets: ["latin"],
  // 한글은 유니코드 범위별로 수백 개 파일로 쪼개진다. 미리 받으면 실제로 쓰는 조각보다 안 쓰는 조각이
  // 먼저 대역폭을 차지해 첫 화면이 늦어지므로, 브라우저가 필요한 조각만 받게 둔다.
  preload: false,
});

export const metadata: Metadata = {
  title: "학생맞춤통합지원 플랫폼",
  description: "학맞통 로컬 명렬표 등록",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${plex.variable} h-full antialiased`}>
      <body className="min-h-full">
        <QueryProvider>
          {children}
          <ReauthModal />
          <Toaster />
        </QueryProvider>
      </body>
    </html>
  );
}
