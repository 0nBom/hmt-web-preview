import Image from "next/image";

export const metadata = { title: "앱에서 열기 · 학생맞춤통합지원", robots: { index: false, follow: false } };

/**
 * 외부 카메라로 QR을 읽었을 때 열리는 안내 화면. 앱이 설치돼 있으면 App Links·Universal Links가 앱을 열고,
 * 그렇지 않으면 이 화면이 보인다. 코드는 주소의 fragment(#code=…)에 있어 서버로 전송되지 않고, 이 화면도 읽지 않는다.
 */
export default function OpenInAppPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-[420px] rounded-2xl border border-line bg-surface p-[26px] text-center">
        <Image src="/brand/logo.png" alt="학생맞춤통합지원" width={168} height={40} className="mx-auto" priority />
        <h1 className="mt-5 text-lg font-bold text-ink">앱에서 열어 주세요</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          이 QR은 학생맞춤통합지원 앱에서 읽어야 연결돼요. 앱을 연 뒤 앱 안의 스캐너로 웹 화면의 QR을 다시 읽어 주세요.
          QR은 만든 지 2분이 지나면 쓸 수 없으니, 만료됐다면 웹에서 새로 만들어 주세요.
        </p>
      </div>
    </main>
  );
}
