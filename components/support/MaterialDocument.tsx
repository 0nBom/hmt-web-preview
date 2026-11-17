import { User } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { TIER_LABEL } from "@/lib/support/meetings";
import { areaSummary, AREA_NAME, detectionSentence, recordDate, recordText, timelineRecords } from "@/lib/support/material";
import type { DetectedStudent, Meeting } from "@/lib/support/types";

export type MaterialOptions = { memo: boolean; role: boolean; photo: boolean };

const H = ({ children }: { children: React.ReactNode }) => (
  <h2 className="mt-7 text-[15px] font-bold leading-[21px] text-brand-dark">{children}</h2>
);

/** 회의자료 본문(A4 느낌의 종이). 설정의 "자료에 넣을 내용"에 따라 메모 원문·직무·사진이 들어간다. */
export function MaterialDocument({
  student,
  meeting,
  tierLine,
  options,
  created,
}: {
  student: DetectedStudent;
  meeting: Meeting;
  tierLine: string;
  options: MaterialOptions;
  created: string;
}) {
  const rows = areaSummary(student);
  const timeline = timelineRecords(student);
  const decision = meeting.decision;
  return (
    <Card className="px-8 pb-10 pt-7 print:border-0 print:p-0">
      <header className="flex items-start justify-between gap-4 border-b-2 border-ink pb-3">
        <div className="flex items-end gap-3">
          {options.photo ? (
            <div aria-hidden className="flex h-14 w-11 shrink-0 items-end justify-center overflow-hidden rounded-[8px] bg-[#dde7e4]">
              <User className="size-9 text-muted" strokeWidth={1.5} />
            </div>
          ) : null}
          <div>
            <p className="text-xs text-muted">학생맞춤통합지원 사례회의 자료 · 대외비</p>
            <p className="mt-0.5 text-[22px] font-bold leading-[31px] text-ink">
              {student.name} ({student.grade}학년 {student.classNo}반 {student.number}번)
            </p>
          </div>
        </div>
        <div className="shrink-0 text-right text-xs leading-[19px] text-muted">
          <p>자료 기간: {student.materialPeriod}</p>
          <p>생성: {created} · 관리자 [이름]</p>
        </div>
      </header>

      <H>1. 감지 사유</H>
      <p className="mt-2 text-sm leading-[22px] text-ink">{detectionSentence(student, tierLine)}</p>

      <H>2. 영역별 관찰 요약</H>
      <div className="mt-2 overflow-x-auto rounded-[10px] border border-line-soft">
        <table className="w-full min-w-[520px] border-collapse text-[13px]">
          <thead>
            <tr className="bg-th text-xs font-semibold text-muted">
              {["영역", "기록한 직무", "주로 기록된 항목", "처음 · 마지막"].map((h) => (
                <th key={h} scope="col" className="px-2.5 py-2 text-left">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.area} className="border-t border-line-soft">
                <th scope="row" className="whitespace-nowrap px-2.5 py-2 text-left font-semibold text-ink">
                  {r.area} {AREA_NAME[r.area]}
                </th>
                <td className="px-2.5 py-2">{r.staff}명</td>
                <td className="px-2.5 py-2">{r.items}</td>
                <td className="whitespace-nowrap px-2.5 py-2">{r.first === r.last ? r.first : `${r.first} · ${r.last}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <H>3. 관찰 기록 (시간순)</H>
      <ul className="mt-2 flex flex-col gap-1">
        {timeline.map((r, i) => (
          <li key={i}>
            <div className="flex items-center gap-2.5 text-[13px] leading-5">
              <span className="w-[52px] shrink-0 text-muted">{recordDate(r)}</span>
              <span className="w-8 rounded-[6px] bg-brand-soft text-center text-[11px] font-bold leading-[18px] text-brand-dark">
                {r.code}
              </span>
              <span className="min-w-0 flex-1 text-ink">{recordText(r)}</span>
              {options.role ? <span className="shrink-0 text-muted">{r.role}</span> : null}
            </div>
            {options.memo ? (
              <p className="ml-[102px] mt-0.5 text-xs leading-[18px] text-ink-2">&ldquo;{r.memo}&rdquo;</p>
            ) : null}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted">
        {options.role ? "기록자는 직무만 표시해요." : "기록자 직무도 표시하지 않았어요."}{" "}
        {options.memo ? "메모 원문이 들어 있어요." : "메모 원문은 설정에서 켠 경우에만 들어가요."}
      </p>

      <section className="mt-6 rounded-[12px] bg-lime-soft px-3.5 py-3 text-lime-deep">
        <h2 className="text-[15px] font-bold leading-[21px]">4. 강점·보호요인</h2>
        {student.strengths.length === 0 ? (
          <p className="mt-1.5 text-sm leading-[22px]">아직 기록된 강점이 없어요. 회의에서 강점을 함께 찾아 보세요.</p>
        ) : (
          <ul className="mt-1.5 text-sm leading-[22px]">
            {student.strengths.map((x) => (
              <li key={x.code}>
                {x.code} {x.label} — {x.detail}
                {options.role ? ` (${x.role})` : ""}
              </li>
            ))}
          </ul>
        )}
      </section>

      <H>5. 이전 지원 이력 (학년 누적)</H>
      <dl className="mt-2 flex flex-col gap-1.5 text-sm leading-[22px]">
        {student.history.map((h) => (
          <div key={h.year} className="flex gap-4">
            <dt className="w-[106px] shrink-0 font-semibold text-ink">{h.year}</dt>
            <dd className="text-ink-2">{h.text}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-muted">관찰 유지로 결정된 학년의 기록은 회의자료에 넣지 않아요.</p>

      <H>6. 논의 안건 (자동 제안)</H>
      <ul className="mt-2 flex flex-col gap-1.5 pl-5 text-sm leading-[21px] text-ink">
        {student.crisis ? <li>긴급 안전 확인: 위기 알림 이후 면담 결과와 보호자 연락 계획 공유</li> : null}
        <li>지원 대상 여부: 관찰된 행동의 맥락 확인 (담임·상담교사 의견)</li>
        <li>지원 단계 결정: 보편 · 선별 · 집중</li>
        <li>사례 담당자와 지원 방법 (상담, 학습, 복지 연계 등)</li>
        <li>
          강점 활용 방안:{" "}
          {student.strengths.length > 0
            ? `${student.strengths.map((x) => x.label).join(", ")}을(를) 지원에 연결`
            : "회의에서 함께 찾기"}
        </li>
        <li>다음 점검일</li>
      </ul>

      <H>7. 결정 사항</H>
      {decision ? (
        <div className="mt-2 rounded-[10px] border border-line-soft px-3.5 py-3 text-sm leading-[22px] text-ink">
          <p>
            <b>지원 필요:</b> {decision.needed ? "필요해요" : "아니요, 관찰 유지"}
            {decision.needed && decision.tier ? ` · ${TIER_LABEL[decision.tier]}` : ""}
          </p>
          {decision.needed ? (
            <>
              <p>
                <b>사례 담당자:</b> {decision.owner}
              </p>
              <p>
                <b>다음 점검일:</b> {decision.nextCheck || "미정"}
              </p>
            </>
          ) : null}
        </div>
      ) : (
        <div className="mt-2 rounded-[10px] border border-dashed border-dash-line px-3.5 py-5 text-center text-[13px] text-muted">
          회의 진행 화면에서 기록하면 자동으로 채워져요
        </div>
      )}
    </Card>
  );
}
