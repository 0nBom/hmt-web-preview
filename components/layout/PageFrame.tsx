import Image from "next/image";

/**
 * Figma 9번(담임 · 제한 열람)처럼 사이드바 없이 로고와 제목을 위에 두는 화면 틀.
 * 교사용 화면은 한 목적의 한 화면이라 사이드바를 두지 않는다.
 */
export function PageFrame({
  title,
  subtitle,
  aside,
  children,
}: {
  title: string;
  subtitle?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex max-w-[1000px] flex-col gap-5 px-6 pb-14 pt-6">
      <header className="flex items-center gap-4">
        <div className="shrink-0 rounded-md bg-white p-0.5">
          <Image src="/brand/logo.png" alt="학생맞춤통합지원" width={118} height={28} priority />
          <Image
            src="/brand/office-of-education.png"
            alt="부산광역시교육청"
            width={72}
            height={10}
            className="ml-auto"
          />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-[26px] font-bold leading-9 text-ink">{title}</h1>
          {subtitle ? <p className="text-[13px] leading-[18px] text-muted">{subtitle}</p> : null}
        </div>
        {aside ? <div className="shrink-0">{aside}</div> : null}
      </header>
      {children}
    </div>
  );
}
