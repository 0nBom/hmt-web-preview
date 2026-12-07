import type { CrisisCode } from "@/lib/api/types";

/** 위기 유형 C01~C07(Figma 위기 신호 화면 문구). */
export const CRISIS_TYPES: { code: CrisisCode; label: string; hint: string }[] = [
  { code: "C01", label: "자해 흔적·암시", hint: "손목·팔의 상처, 자해를 암시하는 말" },
  { code: "C02", label: "자살 관련 언급", hint: "죽고 싶다는 말, 글, 그림" },
  { code: "C03", label: "신체 학대 의심", hint: "설명되지 않는 멍·상처" },
  { code: "C04", label: "방임 의심", hint: "장기간 식사·위생·치료 방치" },
  { code: "C05", label: "성 관련 피해 의심", hint: "피해 진술, 갑작스러운 변화" },
  { code: "C06", label: "학교폭력 피해 진술", hint: "학생 본인·목격 학생의 진술" },
  { code: "C07", label: "가출·연락 두절", hint: "연락이 닿지 않는 장기 결석" },
];

/** 기본 알림 대상(앱 표기). 실제 수신자는 학교 관리자의 라우팅 설정에 따라 서버가 정한다. */
export const DEFAULT_RECIPIENTS: Record<CrisisCode, string[]> = {
  C01: ["전문상담교사", "교감"],
  C02: ["전문상담교사", "교감"],
  C03: ["교감", "아동학대 담당"],
  C04: ["교감", "아동학대 담당"],
  C05: ["교감", "아동학대 담당"],
  C06: ["학교폭력 담당"],
  C07: ["담임", "교감"],
};
