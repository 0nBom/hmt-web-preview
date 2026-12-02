import type { Role } from "@/lib/school/types";

/** 계정에 지정된 역할 이름 칩. 지워진 역할 id는 건너뛴다. */
export function RoleChips({ roleIds, roles }: { roleIds: string[]; roles: Role[] }) {
  const names = roleIds.map((id) => roles.find((r) => r.id === id)?.name).filter((n): n is string => !!n);
  if (names.length === 0) return <span className="text-xs text-muted">역할 없음</span>;
  return (
    <ul className="flex flex-wrap gap-1">
      {names.map((n) => (
        <li key={n} className="rounded-md bg-brand-soft px-2 py-0.5 text-[11px] font-bold text-brand-dark">
          {n}
        </li>
      ))}
    </ul>
  );
}
