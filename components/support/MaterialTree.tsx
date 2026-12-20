import { DUTY_LABEL, SCHOOL_ROLE_LABEL } from "@/lib/api/labels";
import { SUPPORT_LEVEL_LABEL } from "@/lib/support/derive";

/**
 * 회의 근거 자료(material)는 명세에서 자유 형식 객체라서 값의 모양대로 이름·값 목록으로 보여 준다.
 * 서버가 쓰는 영문 키와 코드 값은 업무 용어로 바꿔 보이고, 사전에 없는 키는 "기타 항목"으로만 표시한다(영문 키는 보이지 않는다).
 * 키 목록은 백엔드의 회의자료 생성(meeting_material)을 따랐다. 서버가 키를 바꾸면 이 사전을 맞춰야 한다.
 */
const LABELS: Record<string, string> = {
  student: "학생", students: "학생", grade: "학년", class_no: "반", student_no: "번호", name: "이름", display_name: "이름",
  period: "기간", from: "시작", to: "끝", start: "시작", end: "끝", academic_year: "학년도",
  domains: "관찰 영역", domain: "관찰 영역", areas: "관찰 영역", area: "관찰 영역", code: "영역 코드", label: "이름", title: "제목",
  record_count: "관찰 횟수", records: "관찰 기록", count: "횟수", total: "합계", student_count: "학생 수",
  last_observed_at: "마지막 관찰", last_recorded_at: "마지막 관찰", observed_at: "관찰 시각", recorded_at: "기록 시각",
  strengths: "강점", strength: "강점", strength_count: "강점 수", items: "항목", item: "항목",
  history: "지원 이력", support_history: "지원 이력", previous_meetings: "이전 회의", meetings: "회의", support_level: "지원 단계",
  recorders: "기록자", recorder: "기록자", recorder_role: "기록자 직무", role: "직무", memo: "메모", notes: "메모", reason: "사유", reasons: "감지 사유",
  previous_meeting_count: "이전 사례회의", place_other: "장소 상세",
  crisis: "위기 신호", crisis_alerts: "위기 알림", summary: "요약",
  // 시간순 기록·영역 요약·지원 이력
  timeline: "시간순 기록", at: "기록 일시", observer_count: "관찰자 수",
  item_labels: "관찰 항목", strength_labels: "강점 항목", roles: "기록 당시 직무", intensity: "강도", place: "장소",
  conclusion: "결정", support_plan: "지원 계획", finalized_at: "확정 일시", agenda: "논의 안건",
};
/** 화면에 보이지 않는 내부 식별자와 내부 처리 정보(항목표 기준·저장 일시) */
const HIDDEN = new Set(["id", "meeting_id", "catalog_source", "created_at"]);
/** 키별 코드 값의 한글 표기. 관찰 입력 양식의 강도·장소 이름과 같게 맞춘다. */
const VALUES: Record<string, Record<string, string>> = {
  intensity: { LOW: "약", MEDIUM: "중", HIGH: "강" },
  place: { CLASSROOM: "교실", HALLWAY: "복도", CAFETERIA: "급식실", HEALTH_ROOM: "보건실", PLAYGROUND: "운동장", RESTROOM: "화장실", SCHOOL_WALL: "담벼락", AUDITORIUM: "강당", OTHER: "기타" },
  support_level: SUPPORT_LEVEL_LABEL,
  role: { ...SCHOOL_ROLE_LABEL, ...DUTY_LABEL },
  roles: { ...SCHOOL_ROLE_LABEL, ...DUTY_LABEL },
};
const DATE_KEY = /(_at|_date)$|^(at|from|to|start|end)$/;
const labelOf = (key: string) => LABELS[key];

const when = (v: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(v);
  return m ? `${m[1]}년 ${Number(m[2])}월 ${Number(m[3])}일${m[4] ? ` ${m[4]}:${m[5]}` : ""}` : v;
};

type Scalar = string | number | boolean | null | undefined;
const isScalar = (v: unknown): v is Scalar => v === null || v === undefined || ["string", "number", "boolean"].includes(typeof v);
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
/** 값이 글자·숫자뿐이거나, 그런 값의 목록뿐인 객체(표의 한 줄이 될 수 있는 모양) */
const isFlatRow = (v: unknown): v is Record<string, unknown> =>
  isRecord(v) && Object.values(v).every((x) => isScalar(x) || (Array.isArray(x) && x.every(isScalar)));
/** 표 열의 앞쪽 순서(기록 일시 → 내용 → 부가 정보). 목록에 없는 키는 나온 순서대로 뒤에 둔다. */
const COLUMN_ORDER = ["at", "item_labels", "strength_labels", "intensity", "place", "roles", "memo"];

/** 이전 사례회의 횟수: 0이면 첫 회의, 1 이상이면 횟수로 보여 준다. */
const countText = (n: number) => (n > 0 ? `${n}회` : "없음 (첫 회의)");

const scalarText = (v: Scalar, key: string): string => {
  if (v === null || v === undefined || v === "") return "-";
  if (key === "previous_meeting_count" && typeof v === "number") return countText(v);
  if (typeof v === "boolean") return v ? "예" : "아니요";
  const text = String(v);
  if (typeof v === "string" && DATE_KEY.test(key)) return when(text);
  return VALUES[key]?.[text] ?? text;
};

/** 같은 모양의 객체 목록은 표로 보여 준다. 선은 줄 사이에만 긋고, 열 머리글과 값은 같은 열에 맞춘다. */
function RowsTable({ rows }: { rows: Record<string, unknown>[] }) {
  const seen = [...new Set(rows.flatMap((r) => Object.keys(r)))].filter((k) => !HIDDEN.has(k));
  // 기타 장소의 상세 내용은 장소 칸에 함께 보이므로 따로 열을 만들지 않는다.
  const merged = seen.includes("place") && seen.includes("place_other") ? seen.filter((k) => k !== "place_other") : seen;
  const keys = [...COLUMN_ORDER.filter((k) => merged.includes(k)), ...merged.filter((k) => !COLUMN_ORDER.includes(k))];
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse text-[13px] leading-5">
        <thead>
          <tr className="text-xs font-semibold text-muted">
            {keys.map((k) => <th key={k} scope="col" className="whitespace-nowrap px-3 py-2 text-left align-bottom">{labelOf(k) ?? "기타 항목"}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-line-soft align-top">
              {keys.map((k) => {
                const v = row[k];
                const list = Array.isArray(v) ? (v as Scalar[]) : null;
                return (
                  <td key={k} className={`px-3 py-2 text-ink ${list ? "break-keep" : "whitespace-nowrap"}`}>
                    {list ? (list.length === 0 ? <span className="text-muted">없음</span> : list.map((x, j) => <div key={j}>{scalarText(x, k)}</div>)) : k === "place" && v === "OTHER" && typeof row.place_other === "string" && row.place_other ? `기타 (${row.place_other})` : scalarText(v as Scalar, k)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function MaterialTree({ value, depth = 0, field }: { value: unknown; depth?: number; field?: string }) {
  if (value === null || value === undefined) return <span className="text-muted">-</span>;
  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="text-muted">없음</span>;
    if (value.every(isFlatRow)) return <RowsTable rows={value as Record<string, unknown>[]} />;
    return (
      <ul className="space-y-1.5">
        {value.map((item, i) => (
          <li key={i} className="rounded-[8px] bg-canvas px-2.5 py-1.5">
            <MaterialTree value={item} depth={depth + 1} field={field} />
          </li>
        ))}
      </ul>
    );
  }
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).filter(([k]) => !HIDDEN.has(k));
    if (entries.length === 0) return <span className="text-muted">없음</span>;
    return (
      <dl className={depth === 0 ? "space-y-3" : "space-y-1.5"}>
        {entries.map(([key, v]) => {
          const known = labelOf(key);
          return (
          <div key={key} className={depth === 0 ? "" : "grid grid-cols-[110px_minmax(0,1fr)] gap-2"}>
            <dt className="text-xs font-semibold text-muted">
              {known ?? "기타 항목"}
            </dt>
            <dd className="break-words text-[13px] leading-5 text-ink">
              {typeof v === "string" && DATE_KEY.test(key) ? when(v) : <MaterialTree value={v} depth={depth + 1} field={key} />}
            </dd>
          </div>
          );
        })}
      </dl>
    );
  }
  if (typeof value === "boolean") return <>{value ? "예" : "아니요"}</>;
  if (field === "previous_meeting_count" && typeof value === "number") return <>{countText(value)}</>;
  const text = String(value);
  return <>{(field && VALUES[field]?.[text]) ?? text}</>;
}
