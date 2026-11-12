/** 클라우드 OpenAPI의 StudentSummary. 이름·참조 번호만 있고 지원 기록 원문은 없다. */
export type StudentSummary = {
  id: string;
  reference: string;
  display_name: string;
};

/** 명세 상 StudentListResponse의 maxItems */
export const STUDENT_LIST_LIMIT = 50;

export type DevSessionInput = {
  schoolId: string;
  year: number;
  grade?: number;
  classroom?: number;
};
