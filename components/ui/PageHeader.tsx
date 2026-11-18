export function PageHeader({
  title,
  description,
  aside,
}: {
  title: string;
  description?: string;
  aside?: React.ReactNode;
}) {
  return (
    <header className="flex items-end justify-between gap-6">
      <div>
        <h1 className="text-[26px] font-bold leading-9 text-ink">{title}</h1>
        {description ? (
          <p className="mt-0.5 text-sm leading-5 text-muted">{description}</p>
        ) : null}
      </div>
      {aside ? <div className="shrink-0">{aside}</div> : null}
    </header>
  );
}
