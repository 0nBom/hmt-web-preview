/** 클라우드 OpenAPI 스키마(필요한 것만). 필드 이름은 명세와 같다. */

export type AccountState = "PENDING" | "ACTIVE" | "SUSPENDED" | "PENDING_APPROVAL" | "REJECTED";
export type DutyCode = "HOMEROOM" | "COUNSELOR" | "OTHER_STAFF" | "SCHOOL_VIOLENCE" | "CHILD_ABUSE";

/** 학년·반·번호는 현재 학년도에 유효한 학적이 없으면 null이다. */
export type StudentSummary = {
  id: string;
  reference: string;
  display_name: string;
  grade?: number | null;
  class_no?: number | null;
  student_no?: number | null;
  /** 등록된 사진이 없으면 null. 사진은 GET /api/students/{id}/photos/{photo_id}로 받는다. */
  photo_id?: string | null;
};
export type StudentRecord = StudentSummary & { support_note: string; version: number };

export type LoginRequest = { login_id: string; password: string };
/** 로그인 뒤 다음에 해야 할 일. 기기 관련 값은 모바일 앱에서만 풀 수 있다. */
export type SessionNext = "PASSKEY" | "REGISTER_DEVICE" | "REGISTER_APP_DEVICE" | "VERIFY_APP_DEVICE" | "READY";
export type Session = {
  state: "PRIMARY_VERIFIED" | "ACTIVE" | "REAUTH_REQUIRED";
  login_id: string;
  next: SessionNext;
};
/** 앱 연결 QR 발급 결과(HandoffIssued): 일회용 코드와 만료 시각(최대 2분) */
export type AppHandoff = { code: string; expires_at: string };

/** 패스키 검증 결과(PasskeyVerifiedResponse): 성공해도 앱 기기 확인이 더 필요할 수 있다. */
export type PasskeyVerified = { state: "PRIMARY_VERIFIED" | "ACTIVE"; next: SessionNext };
export type Me = { id: string; login_id: string; school_id: string; roles: Array<"TEACHER" | "SECURITY_ADMIN"> };

export type School = { school_id: string; name: string };
export type Duty = { code: string; label: string };

export type DashboardAccount = { user_id: string; state: AccountState; login_id: string; name: string | null };
export type AccountPage = { accounts: DashboardAccount[]; next_after: string | null };
export type AccountContact = { login_id: string; name: string; email: string; phone: string };
export type StudentListClass = { grade: number; class_no?: number | null };
export type AccountIssueRequest = AccountContact & {
  duty_codes?: DutyCode[];
  grade?: number | null;
  class_no?: number | null;
  student_list_classes?: StudentListClass[] | null;
};
export type AccountIssued = {
  state: "PENDING";
  user_id: string;
  login_id: string;
  activation_code: string;
  expires_in: number;
  duty_codes: string[];
};
export type AccountCode = Omit<AccountIssued, "duty_codes">;
export type IssuedSchoolAdmin = {
  user_id: string;
  school_id: string;
  login_id: string;
  state: string;
  activation_code: string;
  expires_in: number;
};
export type AccountStatus = { user_id: string; state: AccountState };

export type SchoolOverview = {
  login_id: string;
  school: School;
  accounts: Record<string, number>;
};

export type ObservationCategory = "L" | "E" | "B" | "H" | "F" | "S";
export type Observation = {
  id: string;
  student_id: string;
  category: ObservationCategory;
  content: string;
  created_at: string;
};
export type ObservationPage = { observations: Observation[]; next_cursor: string | null };

export type SupportLevel = "NONE" | "UNIVERSAL" | "MONITOR" | "TARGETED" | "INTENSIVE";
export type MeetingState = "DRAFT" | "FINALIZED";
export type MeetingSummary = {
  id: string;
  title: string;
  academic_year: number;
  state: MeetingState;
  version: number;
  support_level: SupportLevel | null;
  retention_type: "GENERAL" | "RETAINED";
  result: "SUPPORT_CONFIRMED" | "MONITORING_CONTINUED" | "NOT_CRITICAL" | null;
  created_at: string;
};
export type Meeting = MeetingSummary & {
  reason: string;
  material: Record<string, unknown>;
  notes: string;
  conclusion: string;
  support_plan: string;
  updated_at: string;
  finalized_at: string | null;
};
export type ObservationStudent = { grade: number; class_no: number; student_no: number; name: string };
export type MeetingCreate = { student: ObservationStudent; title: string; reason: string };
export type MeetingEdit = { version: number; title?: string | null; notes?: string; conclusion?: string; support_plan?: string };
export type MeetingFinalize = { version: number; support_level: SupportLevel; conclusion: string; support_plan?: string };
/** 감지 통계(GET /api/school-admin/observations/stats) */
export type StatsCodeCount = { code: string; record_count?: number | null };
export type ObservationStats = {
  period: { from: string; to: string; bucket: "week" | "month" };
  totals: { record_count?: number | null; student_count?: number | null };
  series: { start: string; record_count?: number | null; student_count?: number | null }[];
  domains: { code: string; record_count?: number | null; items: StatsCodeCount[] }[];
  strengths: StatsCodeCount[];
  groups: { record_count?: number | null; student_count?: number | null; school_id?: string | null; school_name?: string | null; grade?: number | null; class_no?: number | null }[];
};
export type EducationStatsQuery = { from?: string | null; to?: string | null; bucket?: "week" | "month"; school_id?: string | null };
export type ObservationStatsQuery = { from?: string | null; to?: string | null; bucket?: "week" | "month"; grade?: number | null; class_no?: number | null };

/** 회의 후보(감지 학생): 학교 관리자가 학적별 감지 사유와 기존 회의를 본다 */
export type CandidateReason = { source: "OBSERVATION_SIGNAL" | "CRISIS_ALERT"; id: string; label: string };
export type MeetingCandidate = {
  enrollment_id: string;
  display_name: string;
  grade: number;
  class_no: number;
  student_no: number;
  reasons: CandidateReason[];
  status: "WAITING" | "SCHEDULED" | "IN_SUPPORT";
  meeting_id: string | null;
  meeting_state: MeetingState | null;
  strength_count: number;
};
export type MeetingCandidatePage = { students: MeetingCandidate[]; next_cursor: string | null };
export type MeetingFromDetection = { source: CandidateReason["source"]; id: string };

/** 회의 소집(일정·장소·참석자). 소집 version은 회의 자료 version과 별개다. */
export type Convocation = {
  meeting_id: string;
  version: number;
  state: "SCHEDULED" | "CANCELLED";
  starts_at: string;
  ends_at: string;
  location: string;
  participant_ids: string[];
  updated_at: string;
};
export type ConvocationInput = {
  version: number;
  review_signal_id?: string | null;
  starts_at: string;
  ends_at: string;
  location: string;
  participant_ids: string[];
};
export type ConvocationNotice = {
  id: string;
  meeting_id: string;
  version: number;
  kind: "CONVOKED" | "UPDATED" | "CANCELLED";
  starts_at: string;
  ends_at: string;
  location: string;
  recipient_count: number;
};
export type ParticipantCandidatePage = { candidates: { user_id: string }[]; next_cursor: string | null };

export type MeetingExport = { id: string; kind: "PDF" | "PRINT"; version: number; created_at: string; include_memo: boolean; include_photos: boolean };
export type MeetingExportInput = { version: number; kind?: "PDF" | "PRINT"; include_memo?: boolean; include_photos?: boolean };

export type CrisisAlert = {
  id: string;
  student_id: string;
  crisis_code: string;
  content: string;
  created_at: string;
  /** 1차(PRIMARY) 담당자에게 먼저 가고, 확인이 없으면 2차(SECONDARY)로 넘어간다 */
  delivery_stage: "PRIMARY" | "SECONDARY";
  acknowledged_at: string | null;
};
export type CrisisAlertPage = { alerts: CrisisAlert[]; next_cursor: string | null };
export const STUDENT_LIST_LIMIT = 50;

/** WebAuthn 옵션·응답(명세의 AssertionOptionsResponse 등). 바이너리 값은 base64url 문자열이다. */
type CredentialDescriptor = { id: string; type: "public-key"; transports?: string[] };
export type AssertionOptions = {
  ceremony_id: string;
  publicKey: {
    challenge: string;
    timeout?: number;
    rpId: string;
    allowCredentials?: CredentialDescriptor[];
    userVerification: "required";
  };
};
export type RegistrationOptions = {
  ceremony_id: string;
  publicKey: {
    rp: { name: string; id: string };
    user: { id: string; name: string; displayName: string };
    challenge: string;
    pubKeyCredParams: Array<{ type: "public-key"; alg: number }>;
    timeout?: number;
    excludeCredentials?: CredentialDescriptor[];
    authenticatorSelection: { residentKey: "required"; requireResidentKey: boolean; userVerification: "required" };
    attestation: "none";
  };
};
type CredentialCommon = {
  id: string;
  rawId: string;
  type: "public-key";
  authenticatorAttachment?: "platform" | "cross-platform" | null;
  clientExtensionResults?: Record<string, unknown>;
};
export type AssertionRequest = {
  ceremony_id: string;
  credential: CredentialCommon & {
    response: { clientDataJSON: string; authenticatorData: string; signature: string; userHandle?: string | null };
  };
};
export type RegistrationRequest = {
  ceremony_id: string;
  credential: CredentialCommon & { response: { clientDataJSON: string; attestationObject: string; transports?: string[] } };
};
export type IssuedActivationRequest = { activation_code: string; password: string; login_id: string };

/** 학교 회의 정책(GET/PUT /api/school-admin/meeting-policy) */
export type MeetingPolicy = {
  year_start_month: number;
  year_start_day: number;
  graduation_month: number | null;
  graduation_day: number | null;
  watermark: string;
  version: number;
};
export type MeetingPolicyInput = Omit<MeetingPolicy, "version"> & { version: number };

/** 회의 권한 위임에 쓰는 권한 이름(명세의 meeting.* 설명에 나오는 5가지) */
export const MEETING_PERMISSIONS = [
  { id: "meeting.read", label: "회의 열람", help: "같은 학교의 회의 목록과 자료를 봐요." },
  { id: "meeting.generate", label: "회의 자료 생성", help: "관찰 기록을 모아 회의 자료를 만들고 갱신해요." },
  { id: "meeting.write", label: "의견 작성·확정", help: "의견을 쓰고 지원 수준을 확정하고 사진을 붙여요." },
  { id: "meeting.export", label: "PDF·인쇄 발급", help: "회의자료를 PDF로 받거나 인쇄 요청을 남겨요." },
  { id: "meeting.include_sensitive", label: "메모·사진 포함", help: "발급·첨부할 때 관찰 메모 원문과 사진을 넣어요." },
] as const;
export type MeetingPermissionId = (typeof MEETING_PERMISSIONS)[number]["id"];
export type MeetingGrant = { user_id: string; permission: string };

/** 학생 명단 한 줄. 이름은 명단에 없고 학적(학년·반·번호)만 올린다. */
export type StudentRosterEntry = {
  student_id: string;
  school_id: string;
  academic_year: number;
  grade: number;
  class_no: number;
  student_no: number;
  /** 선택. 보내면 서버가 같은 학생 재전송 때 이름이 다른지 검사한다(다르면 409). */
  name?: string;
  valid_from: string;
  previous_enrollment_id?: string | null;
  /** 선택. 생략하면 기존 사진을 유지한다. PNG/JPEG, 요청당 사진 항목은 최대 STUDENT_ROSTER_PHOTO_MAX건. */
  photo?: { mime: "image/png" | "image/jpeg"; content_base64: string };
};
export const STUDENT_ROSTER_MAX = 500;
export const STUDENT_ROSTER_PHOTO_MAX = 50;

/** 교직원 역할·권한(서버). 역할은 권한 묶음과 학생 범위를 가지고, 계정에 지정한다. */
export type StaffStudentScope = { academic_year: number; all_classes?: boolean; classes?: StudentListClass[] };
export type StaffPermission = { permission: string; label: string; scope_type: "school" | "student_classes" };
export type StaffPermissionCatalog = { enabled: boolean; academic_year: number; permissions: StaffPermission[] };
export type StaffRole = {
  id: string;
  name: string;
  permissions: string[];
  scope: StaffStudentScope;
  active: boolean;
  version: number;
  updated_at: string;
  assigned_count: number | null;
};
export type StaffRoleInput = { name: string; permissions: string[]; scope?: StaffStudentScope; active?: boolean };
export type StaffRoleUpdate = StaffRoleInput & { version: number };
export type StaffPermissionOverride = { permission: string; effect: "ALLOW" | "DENY"; scope?: StaffStudentScope };
/** 계정에 줄 역할. role_versions는 화면에서 본 역할 버전이라, 그 사이 역할이 바뀌면 서버가 거부한다. */
export type StaffAccessSelection = {
  role_ids?: string[];
  role_versions?: Record<string, number> | null;
  overrides?: StaffPermissionOverride[];
};
export type StaffAccess = {
  user_id: string;
  version: number;
  role_ids: string[];
  overrides: StaffPermissionOverride[];
  roles: StaffRole[];
};
export type StaffAccessUpdate = StaffAccessSelection & { version: number };

/** 명단 없이 한 명을 발급: 계정 정보 + 역할 */
export type StaffProvisionInput = { account: AccountIssueRequest; access: StaffAccessSelection };
export type StaffIssuedAccount = {
  user_id: string;
  login_id: string;
  state: "PENDING";
  activation_code: string;
  expires_in: number;
  duty_codes: string[];
  access_version: number;
};

/** 명렬(XLSX) 미리보기: 계정은 만들지 않고, 줄마다 발급할 수 있는지와 추천 아이디를 알려 준다. */
export type StaffImportError = { field: string; code: string; message: string };
export type StaffImportRow = {
  row_id: string;
  row_number: number;
  name: string;
  email: string;
  phone: string;
  suggested_login_id: string;
  selectable: boolean;
  errors: StaffImportError[];
};
export type StaffImportPreview = { rows: StaffImportRow[]; row_count: number; selectable_count: number };
export const STAFF_BATCH_MAX = 100;
export type StaffBatchRow = { row_id: string; account: AccountIssueRequest; access: StaffAccessSelection };
export type StaffBatchAccount = StaffIssuedAccount & { row_id: string };
export type StaffBatchResult = {
  batch_id: string;
  state: "ISSUED";
  issued_count: number;
  accounts: StaffBatchAccount[];
  result_expires_at: string;
};

/** 관찰 입력 양식(GET /api/observation-form) */
export type ObservationItem = { code: string; label: string; example: string };
export type ObservationDomain = { code: string; label: string; title: string; items: ObservationItem[] };
export type FormOption = { code: string; label: string };
export type ObservationForm = {
  school_level: string;
  domains: ObservationDomain[];
  strengths: ObservationItem[];
  intensities: FormOption[];
  places: FormOption[];
};
export type ObservationIntensity = "LOW" | "MEDIUM" | "HIGH";
export type ObservationPlace = "CLASSROOM" | "HALLWAY" | "CAFETERIA" | "HEALTH_ROOM" | "OTHER";
export type ObservationRequest = {
  /** 담당 학생 목록에서 고른 학생. 있으면 `student`는 보내지 않는다. */
  student_id?: string;
  student?: ObservationStudent;
  item_codes: string[];
  strength_codes: string[];
  intensity?: ObservationIntensity | null;
  place?: ObservationPlace | null;
  memo?: string;
};
export type ObservationResult = {
  id: string;
  item_codes: string[];
  strength_codes: string[];
  intensity: string | null;
  place: string | null;
  memo: string;
  created_at: string;
};

/** 위기 알림(POST /api/me/crisis-alerts) */
export type CrisisCode = "C01" | "C02" | "C03" | "C04" | "C05" | "C06" | "C07";
export type CrisisAlertRequest = { request_id: string; student_id: string; crisis_code: CrisisCode; content: string };
export type CrisisCreated = { id: string; state: "CREATED"; recipient_count?: number; routing_warning?: "NO_RECIPIENTS" | null };

/** 학교의 사례회의 후보 감지 기준(GET/PUT /api/school-admin/meeting-candidates/criteria) */
export type MeetingCandidateCriteria = {
  match_by: "DOMAIN" | "ITEM";
  min_authors: number;
  window_days: number;
  crisis_immediate: boolean;
};
