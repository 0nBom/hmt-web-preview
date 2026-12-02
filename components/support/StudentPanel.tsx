"use client";

import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AREA_NAME, longDate, type DetectedStudent } from "@/lib/support/derive";
import { useMeetingDraft } from "@/lib/support/draft";
import { useSupportPaths } from "./useSupportPaths";

/** 고른 학생의 관찰 기록(최근 순)과 위기 알림. 사례회의 만들기는 이름을 폼으로 넘기며 회의 목록으로 이동한다. */
export function StudentPanel({ student }: { student: DetectedStudent | null }) {
  const router = useRouter();
  const paths = useSupportPaths();
  const setDraft = useMeetingDraft((s) => s.set);

  if (!student) {
    return (
      <Card className="p-[18px]">
        <p className="text-[13px] text-muted">왼쪽에서 학생을 고르면 관찰 기록이 보여요.</p>
      </Card>
    );
  }

  const reason = `${student.name} 학생 관찰 기록 ${student.total}건 확인`;
  return (
    <Card className="p-[18px]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-bold text-ink">{student.name}</h2>
          {student.reference ? <p className="font-mono text-xs text-muted">{student.reference}</p> : null}
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            setDraft(student.name, reason);
            router.push(paths.meetings);
          }}
        >
          사례회의 만들기
        </Button>
      </div>

      {student.alerts.length > 0 ? (
        <section className="mt-4">
          <h3 className="text-[13px] font-bold text-ink">위기 알림</h3>
          <ul className="mt-1.5 space-y-1.5">
            {student.alerts.map((a) => (
              <li key={a.id} className="rounded-[10px] bg-danger-soft px-3 py-2 text-[13px] text-danger">
                <b className="font-mono">{a.crisis_code}</b> · {longDate(a.created_at)} · {a.delivery_stage === "SECONDARY" ? "2차 전달" : "1차 전달"}
                <p className="mt-0.5 text-ink-2">{a.content}</p>
                <p className="mt-0.5 text-xs">{a.acknowledged_at ? `확인함 · ${longDate(a.acknowledged_at)}` : "아직 확인하지 않았어요"}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-4">
        <h3 className="text-[13px] font-bold text-ink">관찰 기록 {student.observations.length}건</h3>
        {student.observations.length === 0 ? (
          <p className="mt-1.5 text-[13px] text-muted">관찰 기록이 없어요.</p>
        ) : (
          <ul className="mt-1.5 divide-y divide-line-soft">
            {student.observations.map((o) => (
              <li key={o.id} className="py-2.5 text-[13px]">
                <p className="flex items-center gap-1.5">
                  <Badge tone={o.category === "S" ? "lime" : "info"}>{AREA_NAME[o.category] ?? o.category}</Badge>
                  <span className="text-xs text-muted">{longDate(o.created_at)}</span>
                </p>
                <p className="mt-1 break-words leading-5 text-ink-2">{o.content}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Card>
  );
}
