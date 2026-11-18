"use client";

import { FileText, MessageSquare } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { statusOf } from "@/lib/support/meetings";
import { useSupportStore } from "@/lib/support/store";
import type { DetectedStudent } from "@/lib/support/types";
import { StatusBadge } from "./StatusBadge";
import { useSupportPaths } from "./useSupportPaths";

/**
 * 감지 학생 목록. 학생 한 명당 한 줄이고 교직원별 입력 건수는 집계하지 않는다.
 * 줄을 누르면 오른쪽 패널에 그 학생이 열리고, 오른쪽 버튼은 상태에 따라 달라진다.
 */
export function DetectedStudentTable({
  students,
  selectedId,
  onSelect,
}: {
  students: DetectedStudent[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const router = useRouter();
  const paths = useSupportPaths();
  const meetings = useSupportStore((s) => s.meetings);
  const request = useSupportStore((s) => s.request);

  return (
    <Card className="overflow-hidden">
      <CardHeader title="감지 학생 목록" aside="학생 한 명당 한 줄 · 교직원별 입력 건수는 집계하지 않아요" />
      {students.length === 0 ? (
        <p className="border-t border-line-soft px-4 py-10 text-center text-[13px] text-muted">
          이 학년에는 감지된 학생이 없어요.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-[13px]">
            <thead>
              <tr className="bg-th text-xs font-semibold text-muted">
                {["학생", "감지 사유", "강점", "회의 상태", "사례회의"].map((h) => (
                  <th key={h} scope="col" className="whitespace-nowrap px-4 py-2.5 text-left">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {students.map((s) => {
                const meeting = meetings[s.id];
                const status = statusOf(s, meeting);
                const selected = s.id === selectedId;
                const open = () => router.push(paths.material(s.id));
                return (
                  <tr
                    key={s.id}
                    onClick={() => onSelect(s.id)}
                    className={`cursor-pointer border-t border-line-soft ${
                      selected ? "bg-brand-row" : s.crisis ? "bg-danger-row" : "hover:bg-th"
                    }`}
                  >
                    <th scope="row" className="px-4 py-2.5 text-left font-normal">
                      <button
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onSelect(s.id)}
                        className="text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        <span className="block text-sm font-bold leading-5 text-ink">{s.name}</span>
                        <span className="block text-xs text-muted">
                          {s.grade}학년 {s.classNo}반
                        </span>
                      </button>
                    </th>
                    <td className="whitespace-nowrap px-4 py-2.5 text-ink-2">{s.reason}</td>
                    <td className="px-4 py-2.5 font-semibold text-lime-ink">
                      {s.strengths.length === 0 ? "없음" : s.strengths.length}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5">
                      <StatusBadge status={status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5" onClick={(e) => e.stopPropagation()}>
                      {status.kind === "waiting" ? (
                        <Button size="sm" variant="primary" onClick={open}>
                          <MessageSquare aria-hidden className="mr-1.5 size-[15px]" />
                          사례회의
                        </Button>
                      ) : status.kind === "scheduled" ? (
                        <Button size="sm" variant="outlineBrand" onClick={open}>
                          <FileText aria-hidden className="mr-1.5 size-[15px]" />
                          회의자료 보기
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outlineBrand"
                          onClick={() => {
                            request(s.id);
                            open();
                          }}
                        >
                          <MessageSquare aria-hidden className="mr-1.5 size-[15px]" />
                          재회의
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
