export type Tier = 1 | 2 | 3;

/** 관찰 기록 한 건. 기록자는 이름 없이 직무만 둔다. */
export type ObsRecord = {
  /** E04 같은 항목 코드. 맨 앞 글자가 영역 */
  code: string;
  label: string;
  place: string;
  intensity?: "하" | "중" | "상";
  date: { m: number; d: number };
  /** 기록자 직무 (이름은 보관하지 않는다) */
  role: string;
  /** 메모 원문. 회의자료 설정에서 켠 경우에만 자료에 들어간다 */
  memo: string;
};

export type StrengthItem = {
  code: string;
  label: string;
  detail: string;
  role: string;
  date: { m: number; d: number };
};

export type DetectedStudent = {
  id: string;
  /** 이름은 ○로 가린 표기 */
  name: string;
  grade: 1 | 2 | 3;
  classNo: number;
  number: number;
  /** 감지 사유(목록 한 줄) */
  reason: string;
  /** 감지를 일으킨 영역 코드. 위기면 C */
  area: string;
  staffCount: number;
  days: number;
  crisis?: { code: string; title: string; flow: string };
  /** 이전 회의에서 정한 지원 단계(재회의 대상) */
  priorTier?: Tier;
  /** 자료 기간·생성 정보 */
  materialPeriod: string;
  materialCreated: string;
  records: ObsRecord[];
  strengths: StrengthItem[];
  history: { year: string; text: string; short: string }[];
};

export type PlanRow = { what: string; who: string; until: string };

export type Decision = {
  needed: boolean;
  tier: Tier | null;
  owner: string;
  plan: PlanRow[];
  nextCheck: string;
  memo: string;
};

export type Meeting = {
  when: string;
  place: string;
  /** 참석자 id: admin·counselor·homeroom·health 또는 직접 추가한 이름 */
  attendees: string[];
  /** 회의 목록에 올라와 있는지(재회의는 요청하면 올라온다) */
  requested: boolean;
  /** 참석자 알림을 보내 일정이 확정됐는지 */
  confirmed: boolean;
  phase: "draft" | "inProgress" | "done";
  startedAt: number | null;
  decision: Decision | null;
};
