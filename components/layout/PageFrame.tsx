/** 사이드바(AppShell) 안에서 제목과 부제를 위에 두는 화면 틀. */
export function PageFrame({
  title,
  subtitle,
  aside,
  children,
  section = false,
  id,
}: {
  /** 합친 화면 안의 한 구역이면 true: 제목을 h2로, 작게 보여 준다. */
  section?: boolean;
  id?: string;
  title: string;
  subtitle?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <>
      <header id={id} className={`flex items-center gap-4 ${section ? "scroll-mt-4 border-t border-line pt-8" : ""}`}>
        <div className="min-w-0 flex-1">
          {section ? <h2 className="text-[22px] font-bold leading-8 text-ink">{title}</h2> : <h1 className="text-[26px] font-bold leading-9 text-ink">{title}</h1>}
          {subtitle ? <p className="text-[13px] leading-[18px] text-muted">{subtitle}</p> : null}
        </div>
        {aside ? <div className="shrink-0">{aside}</div> : null}
      </header>
      {children}
    </>
  );
}
