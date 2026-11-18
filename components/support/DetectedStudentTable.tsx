"use client";

import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { AREAS, AREA_NAME, shortDate, type DetectedStudent } from "@/lib/support/derive";

/** 감지 학생 목록. 줄을 누르면(또는 키보드로 고르면) 오른쪽 패널에 그 학생의 관찰 기록이 보인다. */
export function DetectedStudentTable({
  students,
  selectedId,
  onSelect,
}: {
  students: DetectedStudent[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <Card className="overflow-hidden">
      <CardHeader title="감지 학생" aside={`${students.length}명`} />
      {students.length === 0 ? (
        <p className="border-t border-line-soft px-4 py-8 text-center text-[13px] text-muted">
          감지된 학생이 없어요. 관찰 기록이 쌓이면 여기에 올라와요.
        </p>
      ) : (
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="bg-th text-xs font-semibold text-muted">
              <th scope="col" className="px-4 py-2.5 text-left">학생</th>
              <th scope="col" className="px-4 py-2.5 text-left">관찰 영역</th>
              <th scope="col" className="px-4 py-2.5 text-right">기록</th>
              <th scope="col" className="px-4 py-2.5 text-left">최근</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => {
              const active = s.id === selectedId;
              return (
                <tr key={s.id} className={`border-t border-line-soft ${active ? "bg-brand-row" : "hover:bg-canvas"}`}>
                  <th scope="row" className="px-4 py-0 text-left">
                    <button
                      type="button"
                      onClick={() => onSelect(s.id)}
                      aria-pressed={active}
                      className="flex w-full flex-col items-start py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
                    >
                      <span className="text-sm font-bold text-ink">
                        {s.name}
                        {s.openAlerts.length > 0 ? (
                          <span className="ml-1.5 align-middle">
                            <Badge tone="danger">위기</Badge>
                          </span>
                        ) : null}
                      </span>
                      {s.reference ? <span className="font-mono text-xs font-normal text-muted">{s.reference}</span> : null}
                    </button>
                  </th>
                  <td className="px-4 py-3">
                    <ul className="flex flex-wrap gap-1">
                      {AREAS.filter((a) => s.areas[a] > 0).map((a) => (
                        <li key={a} className="rounded-md bg-chip px-1.5 py-0.5 text-[11px] font-semibold text-ink-2">
                          {AREA_NAME[a]} {s.areas[a]}
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums text-ink">{s.total}</td>
                  <td className="px-4 py-3 text-muted">{s.lastAt ? shortDate(s.lastAt) : "-"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </Card>
  );
}
