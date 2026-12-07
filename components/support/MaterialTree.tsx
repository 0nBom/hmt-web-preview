/**
 * 회의 근거 자료(material)는 명세에서 자유 형식 객체라서 값의 모양대로 이름·값 목록으로 보여 준다.
 * 서버가 쓰는 영문 키는 업무 용어로 바꿔 보이고, 사전에 없는 키는 "기타 항목"으로 두어 원래 키를 작게 덧붙인다.
 * (실제 키 목록은 명세에 없어서 자주 쓰는 이름만 풀었다. 서버가 키를 정하면 이 사전을 맞춰야 한다.)
 */
const LABELS: Record<string, string> = {
  student: "학생", students: "학생", grade: "학년", class_no: "반", student_no: "번호", name: "이름", display_name: "이름",
  period: "기간", from: "시작", to: "끝", start: "시작", end: "끝", academic_year: "학년도",
  domains: "관찰 영역", domain: "관찰 영역", areas: "관찰 영역", area: "관찰 영역", code: "영역 코드", label: "이름", title: "제목",
  record_count: "관찰 횟수", records: "관찰 기록", count: "횟수", total: "합계", student_count: "학생 수",
  last_observed_at: "마지막 관찰", last_recorded_at: "마지막 관찰", observed_at: "관찰 시각", recorded_at: "기록 시각", created_at: "기록 시각",
  strengths: "강점", strength: "강점", strength_count: "강점 수", items: "항목", item: "항목",
  history: "지원 이력", support_history: "지원 이력", previous_meetings: "이전 회의", meetings: "회의", support_level: "지원 단계",
  recorders: "기록자", recorder: "기록자", recorder_role: "기록자 직무", role: "직무", memo: "메모", notes: "메모", reason: "사유", reasons: "감지 사유",
  crisis: "위기 신호", crisis_alerts: "위기 알림", summary: "요약",
};
const DATE_KEY = /(_at|_date)$|^(from|to|start|end)$/;
const labelOf = (key: string) => LABELS[key];

const when = (v: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(v);
  return m ? `${m[1]}년 ${Number(m[2])}월 ${Number(m[3])}일${m[4] ? ` ${m[4]}:${m[5]}` : ""}` : v;
};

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
        {entries.map(([key, v]) => {
          const known = labelOf(key);
          return (
          <div key={key} className={depth === 0 ? "" : "grid grid-cols-[110px_minmax(0,1fr)] gap-2"}>
            <dt className="text-xs font-semibold text-muted">
              {known ?? "기타 항목"}
              {known ? null : <span className="ml-1 font-normal opacity-60">({key})</span>}
            </dt>
            <dd className="break-words text-[13px] leading-5 text-ink">
              {typeof v === "string" && DATE_KEY.test(key) ? when(v) : <MaterialTree value={v} depth={depth + 1} />}
            </dd>
          </div>
          );
        })}
      </dl>
    );
  }
  if (typeof value === "boolean") return <>{value ? "예" : "아니요"}</>;
  return <>{String(value)}</>;
}
