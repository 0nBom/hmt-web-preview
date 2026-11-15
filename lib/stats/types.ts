import type { AreaCode, CrisisCategory, Grade, SupportTier } from "./areas";

/**
 * 학교 관리자에게 내려가는 관찰 통계(집계값만). 학생·교직원 단위 행은 없고,
 * 학급별·교직원별 건수도 내리지 않는다(담임별 입력 건수가 드러나지 않게 학년 단위까지만 집계).
 */
export type ObservationStats = {
  school_year: number;
  /** 집계에 들어간 달 (학년도 순서) */
  months: number[];
  /** 학년별 재학생 수 */
  enrolled: { grade: Grade; count: number }[];
  /** 월·학년·영역별 관찰 기록 건수 */
  records: { month: number; grade: Grade; area: AreaCode; count: number }[];
  /** 관찰 기록이 한 건 이상 있는 학생 수(학생 중복 제거라 기간별로 따로 센다) */
  observed_students: { grade: Grade; term1: number; term2: number; year: number }[];
  /** 지금 지원 단계별 학생 수(기간과 상관없는 현재 값) */
  tiers: { grade: Grade; tier: SupportTier; count: number }[];
  /** 월별 위기 알림 건수와 확인까지 걸린 평균 시간(분) */
  crisis: { month: number; category: CrisisCategory; count: number; avg_confirm_minutes: number }[];
};
