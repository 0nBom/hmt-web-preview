"use client";

import { useMemo, useState } from "react";

export type SortDir = "asc" | "desc";
type Key = string | number | null | undefined;

/**
 * 열 머리글을 눌러 정렬하는 표를 위한 훅. `accessors`는 정렬 키별로 줄에서 비교할 값을 꺼낸다(비어 있으면 항상 맨 뒤).
 * 같은 열을 다시 누르면 오름차순 → 내림차순 → 정렬 해제 순서로 바뀐다. 해제하면 받은 순서 그대로 보인다.
 */
export function useSort<T, K extends string>(rows: T[], accessors: Record<K, (row: T) => Key | Key[]>, initial?: { key: K; dir: SortDir }) {
  const [sort, setSort] = useState<{ key: K; dir: SortDir } | null>(initial ?? null);

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const get = accessors[sort.key];
    const sign = sort.dir === "asc" ? 1 : -1;
    const cmp = (a: Key, b: Key) =>
      typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b), "ko");
    return rows
      .map((row, i) => ({ row, i, k: ([] as Key[]).concat(get(row)) }))
      .sort((x, y) => {
        for (let n = 0; n < Math.max(x.k.length, y.k.length); n++) {
          const a = x.k[n];
          const b = y.k[n];
          const aEmpty = a == null || a === "";
          const bEmpty = b == null || b === "";
          if (aEmpty || bEmpty) {
            if (aEmpty && bEmpty) continue;
            return aEmpty ? 1 : -1; // 빈 값은 방향과 상관없이 뒤로
          }
          const c = cmp(a, b);
          if (c !== 0) return c * sign;
        }
        return x.i - y.i;
      })
      .map((x) => x.row);
  }, [rows, accessors, sort]);

  const toggle = (key: K) =>
    setSort((cur) => (cur?.key !== key ? { key, dir: "asc" } : cur.dir === "asc" ? { key, dir: "desc" } : null));

  return { sorted, sort, toggle };
}
