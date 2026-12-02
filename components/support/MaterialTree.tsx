/**
 * 회의 근거 자료(material)는 명세에서 자유 형식 객체라서, 값의 모양대로 이름·값 목록으로 그대로 보여 준다.
 * 키 이름은 서버가 정한 그대로 쓰고 해석하지 않는다.
 */
export function MaterialTree({ value, depth = 0 }: { value: unknown; depth?: number }) {
  if (value === null || value === undefined) return <span className="text-muted">-</span>;
  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="text-muted">없음</span>;
    return (
      <ul className="space-y-1.5">
        {value.map((item, i) => (
          <li key={i} className="rounded-[8px] bg-canvas px-2.5 py-1.5">
            <MaterialTree value={item} depth={depth + 1} />
          </li>
        ))}
      </ul>
    );
  }
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) return <span className="text-muted">없음</span>;
    return (
      <dl className={depth === 0 ? "space-y-3" : "space-y-1.5"}>
        {entries.map(([key, v]) => (
          <div key={key} className={depth === 0 ? "" : "grid grid-cols-[110px_minmax(0,1fr)] gap-2"}>
            <dt className="text-xs font-semibold text-muted">{key}</dt>
            <dd className="break-words text-[13px] leading-5 text-ink">
              <MaterialTree value={v} depth={depth + 1} />
            </dd>
          </div>
        ))}
      </dl>
    );
  }
  return <>{String(value)}</>;
}
