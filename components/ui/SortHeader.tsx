import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { SortDir } from "@/hooks/useSort";

/** 눌러서 정렬하는 표 머리글 칸. 지금 정렬 중이면 `dir`로 방향을 알린다. */
export function SortHeader({ label, dir, onSort, className = "" }: { label: string; dir: SortDir | null; onSort: () => void; className?: string }) {
  const Icon = dir === "asc" ? ArrowUp : dir === "desc" ? ArrowDown : ArrowUpDown;
  return (
    <th scope="col" aria-sort={dir === "asc" ? "ascending" : dir === "desc" ? "descending" : "none"} className={`whitespace-nowrap px-4 py-2.5 text-left ${className}`}>
      <button type="button" onClick={onSort} className="-mx-1.5 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand">
        {label}
        <Icon aria-hidden className={`size-3.5 ${dir ? "text-brand" : "opacity-50"}`} />
      </button>
    </th>
  );
}
