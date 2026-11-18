/** 클라우드 OpenAPI의 StudentSummary. 이름·참조 번호만 있고 지원 기록 원문은 없다. */
export type StudentSummary = {
  id: string;
  reference: string;
  display_name: string;
  /**
   * 명세에는 없는 개발용 필드(로컬 백엔드): 명렬표에 기재된 실제 학년·반·번호.
   * 클라우드 응답에는 없을 수 있어서 선택값으로 다룬다.
   */
  grade?: number;
  classroom?: number;
  number?: number;
};

/** 명세 상 StudentListResponse의 maxItems */
export const STUDENT_LIST_LIMIT = 50;

export type DevSessionInput = {
  schoolId: string;
  year: number;
  grade?: number;
  classroom?: number;
};
