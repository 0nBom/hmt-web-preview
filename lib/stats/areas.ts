/**
 * 관찰 통계에서 쓰는 영역·단계·위기 분류(TF 회의 자료의 코드 체계 기준).
 * 강점(S)은 어려움 신호가 아니라 보호요인이라 통계에서도 따로 센다.
 */
export const OBSERVATION_AREAS = [
  { code: "L", label: "학습", strength: false },
  { code: "E", label: "정서·심리", strength: false },
  { code: "B", label: "행동·관계", strength: false },
  { code: "H", label: "건강·기본생활", strength: false },
  { code: "F", label: "가정·환경", strength: false },
  { code: "S", label: "강점", strength: true },
] as const;

export type AreaCode = (typeof OBSERVATION_AREAS)[number]["code"];

export const AREA_LABEL: Record<AreaCode, string> = Object.fromEntries(
  OBSERVATION_AREAS.map((a) => [a.code, a.label]),
) as Record<AreaCode, string>;

/** 어려움·관심 신호에 해당하는 영역(강점 제외) */
export const CONCERN_AREAS: readonly AreaCode[] = OBSERVATION_AREAS.filter((a) => !a.strength).map((a) => a.code);

export const SUPPORT_TIERS = [
  { tier: 1, label: "1 보편", description: "학급·학교 차원의 기본 지원" },
  { tier: 2, label: "2 선별", description: "소규모 추가 지원" },
  { tier: 3, label: "3 집중", description: "개별 집중 지원" },
] as const;

export type SupportTier = (typeof SUPPORT_TIERS)[number]["tier"];

/** 위기 알림은 사례 내용 없이 분류별 건수만 통계로 낸다. */
export const CRISIS_CATEGORIES = [
  { id: "selfharm", label: "자해·자살 관련", codes: "C01·C02" },
  { id: "abuse", label: "학대·방임·성 관련 피해 의심", codes: "C03~C05" },
  { id: "violence", label: "학교폭력 피해 진술", codes: "C06" },
  { id: "missing", label: "가출·연락 두절", codes: "C07" },
] as const;

export type CrisisCategory = (typeof CRISIS_CATEGORIES)[number]["id"];

export const GRADES = [1, 2, 3] as const;
export type Grade = (typeof GRADES)[number];

/** 학기 구분: 1학기 3~8월, 2학기 9월~이듬해 2월 */
export const TERMS = [
  { id: "year", label: "학년도 전체" },
  { id: "term1", label: "1학기" },
  { id: "term2", label: "2학기" },
] as const;
export type TermFilter = (typeof TERMS)[number]["id"];

export const termOfMonth = (month: number): "term1" | "term2" => (month >= 3 && month <= 8 ? "term1" : "term2");
