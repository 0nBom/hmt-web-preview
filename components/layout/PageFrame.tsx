/** 사이드바(AppShell) 안에서 제목과 부제를 위에 두는 화면 틀. */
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
    <>
      <header className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="text-[26px] font-bold leading-9 text-ink">{title}</h1>
          {subtitle ? <p className="text-[13px] leading-[18px] text-muted">{subtitle}</p> : null}
        </div>
        {aside ? <div className="shrink-0">{aside}</div> : null}
      </header>
      {children}
    </>
  );
}
