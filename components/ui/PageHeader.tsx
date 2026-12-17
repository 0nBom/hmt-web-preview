export function PageHeader({
  title,
  description,
  aside,
  section = false,
  id,
}: {
  /** 합친 화면 안의 한 구역이면 true: 제목을 h2로, 작게 보여 준다. */
  section?: boolean;
  /** 구역 바로가기용 앵커(#id) */
  id?: string;
  title: string;
  description?: string;
  aside?: React.ReactNode;
}) {
  return (
    <header id={id} className={`flex items-end justify-between gap-6 ${section ? "scroll-mt-4 border-t border-line pt-8" : ""}`}>
      <div>
        {section ? <h2 className="text-[22px] font-bold leading-8 text-ink">{title}</h2> : <h1 className="text-[26px] font-bold leading-9 text-ink">{title}</h1>}
        {description ? (
          <p className="mt-0.5 text-sm leading-5 text-muted">{description}</p>
        ) : null}
      </div>
      {aside ? <div className="shrink-0">{aside}</div> : null}
    </header>
  );
}
