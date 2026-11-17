import { Mic } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { AREA_NAME } from "@/lib/support/material";
import type { DetectedStudent } from "@/lib/support/types";

/** 녹음 기록(선택). 가장 나중에 만드는 기능이라 아직 쓸 수 없다. */
export function RecordingCard() {
  return (
    <section className="rounded-2xl border border-dashed border-dash-line bg-surface p-[18px]">
      <div className="flex items-center gap-2">
        <Mic aria-hidden className="size-4 text-ink" />
        <h2 className="flex-1 text-[15px] font-semibold leading-[21px] text-ink">녹음으로 기록 (선택)</h2>
        <Badge tone="neutral">최후순위 개발</Badge>
      </div>
      <p className="mt-3 text-[13px] leading-[21px] text-ink-2">
        필요할 때만 켜요. 참석자 구두 동의를 확인한 뒤 노트북에서 음성을 글로 바꾸고, 회의가 끝나면 AI가 결정 칸을
        초안으로 채워요. 관리자가 확인해야 저장돼요. 음성과 녹취록은 요약 직후 삭제돼요.
      </p>
      <button
        type="button"
        disabled
        className="mt-4 h-10 w-full cursor-not-allowed rounded-[10px] border border-line bg-canvas text-[13px] font-semibold text-placeholder"
      >
        동의 확인 후 녹음 시작
      </button>
    </section>
  );
}

/** 회의자료 핵심 네 줄. 자료 본문과 같은 모의 데이터에서 만든다. */
export function MaterialDigestCard({ student }: { student: DetectedStudent }) {
  const concerns = student.records.filter((r) => !r.code.startsWith("S"));
  const labels = [...new Set(concerns.map((r) => r.label))].slice(0, 3).join(", ");
  const earlier = student.history.length > 1 ? student.history[1].short : null;
  const lines = [
    `${student.area} ${AREA_NAME[student.area]?.split("·")[0]} · 교직원 ${student.staffCount}명 · ${student.days}일`,
    `${labels}${concerns.length > 3 ? ` 외 ${concerns.length - 3}건` : ""}`,
    student.strengths.length > 0 ? `강점: ${student.strengths.map((x) => x.label).join(", ")}` : "강점: 아직 기록 없음",
    earlier ? `이전 지원: ${earlier}` : "이전 지원 이력 없음",
  ];
  return (
    <Card className="p-[18px]">
      <h2 className="text-[15px] font-semibold leading-[21px] text-ink">회의자료 핵심</h2>
      <ul className="mt-3 text-[13px] leading-[22px] text-ink-2">
        {lines.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
    </Card>
  );
}

export function AfterSaveCard() {
  return (
    <Card className="p-[18px]">
      <h2 className="text-[15px] font-semibold leading-[21px] text-ink">저장하면</h2>
      <ul className="mt-3 text-[13px] leading-[22px] text-ink-2">
        <li>사례 담당자에게 배정 알림이 가요.</li>
        <li>관찰을 기록한 교직원에게는 &lsquo;지원 중&rsquo;만 보여요.</li>
        <li>점검일에 새 기록을 반영한 자료가 다시 만들어져요.</li>
      </ul>
    </Card>
  );
}
