import type { StudentListScope } from "@/lib/api/types";

/**
 * 쿼리 키 모음. 키를 문자열로 흩뿌리지 않고 여기서만 만들어, 무효화(invalidateQueries) 때 오타가 나지 않게 한다.
 * 앞쪽 요소가 같으면 묶어서 무효화된다(예: `queryKeys.students.all`은 모든 범위의 학생 목록).
 */
export const queryKeys = {
  me: ["me"] as const,
  appDevice: ["my-app-device"] as const,
  candidateCriteria: ["candidate-criteria"] as const,
  /** 로그인한 계정의 권한·학교. 화면마다 다시 묻지 않도록 한 번 확인해 두고, 계정이 바뀌면 비운다. */
  access: ["access"] as const,
  mySchool: (schoolAdmin: boolean) => ["my-school", schoolAdmin] as const,
  mySchoolAll: ["my-school"] as const,
  students: {
    all: ["students"] as const,
    list: (scope: StudentListScope) => ["students", scope] as const,
  },
  gradeSettings: ["grade-settings"] as const,
  observationForm: ["observation-form"] as const,
  meetingPolicy: ["meeting-policy"] as const,
  rolePolicies: ["role-policies"] as const,
  schoolAdminsOf: (schoolId: string | null) => ["school-admins", schoolId] as const,
  schoolAdmins: (schoolId: string | null, filter: { state: string; q: string }) => ["school-admins", schoolId, filter] as const,
  schoolOverview: ["school-overview"] as const,
  duties: ["duties"] as const,
  /** 교직원 계정 목록 전체(조건별). 발급·정지 같은 변경 뒤 한꺼번에 무효화한다. */
  staffAll: ["staff-accounts"] as const,
  staffAccounts: (filter: { state: string; q: string }) => ["staff-accounts", filter] as const,
  /** 사례회의 목록(필터별). 감지 화면과 회의 목록이 같은 키를 나눠 쓴다. */
  meetings: (filter: { support_required?: boolean }) => ["meetings", filter] as const,
  meetingsAll: ["meetings"] as const,
  meeting: (id: string) => ["meeting", id] as const,
  meetingExports: (id: string) => ["meeting-exports", id] as const,
  convocationAll: ["meeting-convocation"] as const,
  convocation: (id: string) => ["meeting-convocation", id] as const,
  participantCandidates: ["participant-candidates"] as const,
  /** 회의 후보(감지 학생) */
  meetingCandidates: ["meeting-candidates"] as const,
  schoolStats: (query: object) => ["school-stats", query] as const,
  schoolStatsAll: ["school-stats"] as const,
  studentObservationsAll: ["student-observations"] as const,
  myObservations: ["my-observations"] as const,
  studentObservations: (studentId: string) => ["student-observations", studentId] as const,
  student: (studentId: string) => ["student", studentId] as const,
  accountDetail: (userId: string) => ["account-detail", userId] as const,
  schoolAdminDetail: (schoolId: string, userId: string) => ["school-admin-detail", schoolId, userId] as const,
  studentProgress: (studentId: string) => ["student-progress", studentId] as const,
  studentProgressAll: ["student-progress"] as const,
  educationOverview: ["education-overview"] as const,
  managedSchools: ["managed-schools"] as const,
  educationStats: (query: object) => ["education-stats", query] as const,
};
