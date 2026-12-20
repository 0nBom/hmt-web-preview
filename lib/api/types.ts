/** 클라우드 OpenAPI 스키마(필요한 것만). 필드 이름은 명세와 같다. */

export type AccountState = "PENDING" | "ACTIVE" | "SUSPENDED" | "PENDING_APPROVAL" | "REJECTED";
export type DutyCode = "HOMEROOM" | "COUNSELOR" | "OTHER_STAFF" | "SCHOOL_VIOLENCE" | "CHILD_ABUSE" | "HEAD_TEACHER";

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
export type Me = {
  id: string; login_id: string; school_id: string; roles: Array<"TEACHER" | "SECURITY_ADMIN">;
  duty_codes?: string[]; grade?: number | null; class_no?: number | null;
  /** 프로필이 등록되지 않은 계정은 세 값이 모두 null이다. */
  name?: string | null; email?: string | null; phone?: string | null;
};

export type School = { school_id: string; name: string };
export type Duty = { code: string; label: string };

/** 학교 관리자 발급 출처: 교육청이 최초로 발급(EDUCATION_OFFICE), 학교 관리자가 위임해 추가(SCHOOL), 그 밖(일반 교직원 등)은 null */
export type AdminOrigin = "EDUCATION_OFFICE" | "SCHOOL";
export type DashboardAccount = { user_id: string; state: AccountState; login_id: string; name: string | null; admin_origin?: AdminOrigin | null };
/** 계정 한 건 상세(연락처·활성화 만료). 프로필이 없으면 email·phone은 null이다. */
export type AccountDetail = DashboardAccount & { email: string | null; phone: string | null; activation_expires_at: string | null };
export type AccountProfileInput = { name: string; email: string; phone: string };
export type AccountPage = { accounts: DashboardAccount[]; next_after: string | null };
export type AccountContact = { login_id: string; name: string; email: string; phone: string };
export type AccountIssueRequest = AccountContact & {
  duty_codes?: DutyCode[];
  grade?: number | null;
  class_no?: number | null;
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
export type MeetingState = "DRAFT" | "FINALIZED" | "ENDED";
export type MeetingSummary = {
  convocation: Convocation | null;
  id: string;
  title: string;
  academic_year: number;
  state: MeetingState;
  version: number;
  support_level: SupportLevel | null;
  retention_type: "GENERAL" | "RETAINED";
  result: "SUPPORT_CONFIRMED" | "MONITORING_CONTINUED" | "NOT_CRITICAL" | null;
  created_at: string;
  student_id: string;
  /** 회의 당시 학생 이름·학년·반·번호. 예전 자료는 연결된 학적에서 채우고, 그것도 못 읽으면 null */
  student: ObservationStudent | null;
};
/** GET /api/meetings 응답 한 쪽. next_offset이 null이면 마지막 쪽이다. */
export type MeetingListPage = {
  meetings: MeetingSummary[];
  next_offset?: number | null;
  /** 학교 전체의 확정 회의 지원 단계별 건수(목록 쪽수와 무관) */
  finalized_support_counts?: Partial<Record<SupportLevel, number>>;
};
/** 교내 학생맞춤통합지원 신청서의 입력 칸(서버 ApplicationFields). 칸을 비워 두면 빈 문자열·빈 배열이다. */
export type ApplicationFields = {
  applicant_name: string; position: string; relationship: string;
  birth_date: string; gender: "남" | "여" | ""; student_phone: string; guardian_phone: string; address: string;
  benefits: string[]; family: string[]; family_other: string; student_status: string[]; student_other: string;
  academic: string[]; academic_other: string; emotional: string[]; emotional_other: string;
  care: string[]; care_other: string; economic: string[]; economic_other: string; difficulty_other: string;
  reason: string; support_request: string;
  /** 회의 시작일(시작 전에는 생성일). 서버가 정하며 화면에서 바꾸지 않는다. */
  application_date: string | null;
};
/** 회의자료에 연결된 관찰 기록의 작성자 명단. 서버가 계산하며 저장 요청에는 보내지 않는다. */
export type ApplicationRecorder = { name: string | null; position: string; relationship: string };
export type MeetingApplicationForm = { student_name: string; grade: number; class_no: number; /** 이전 신청서에는 없을 수 있다. */ recorders?: ApplicationRecorder[]; fields: ApplicationFields };

export type Meeting = Omit<MeetingSummary, "convocation"> & {
  /** 소집 권한만 있거나 기존 확정 회의에는 null일 수 있다. */
  application_form?: MeetingApplicationForm | null;
  started_at?: string | null;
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
export type MeetingEdit = { version: number; /** 신청서에서 바꿀 칸만(보내지 않은 칸은 유지) */ application_form?: Partial<ApplicationFields> | null; title?: string | null; notes?: string; conclusion?: string; support_plan?: string; support_level?: SupportLevel | null };
export type MeetingFinalize = { version: number; application_form?: Partial<ApplicationFields> | null; notes?: string; support_level: SupportLevel; conclusion: string; support_plan?: string };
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
export type EducationStatsQuery = { from?: string | null; to?: string | null; bucket?: "week" | "month"; /** 여러 학교는 배열로 보낸다(같은 이름을 반복). 비우면 관할 전체. */ school_id?: string | string[] | null };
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
  /** 서버는 회의 대기 학생만 돌려준다(일정이 잡혔거나 진행·확정된 학생은 목록에서 빠진다). */
  status: "WAITING";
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
  /** 참석자의 이름·직무·담임 반. 요청에는 participant_ids만 보낸다. */
  participants: MeetingParticipant[];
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
/** 회의 참석자(후보와 소집 내역이 같은 모양). 이름이 없으면 display_name이 "학교 관리자" 또는 "교직원"이다. */
export type MeetingParticipant = {
  user_id: string;
  name: string | null;
  display_name: string;
  duty_codes: string[];
  grade: number | null;
  class_no: number | null;
  is_school_admin: boolean;
};
export type ParticipantCandidatePage = { candidates: MeetingParticipant[]; next_cursor: string | null };

export type MeetingExport = { id: string; kind: "PDF" | "PRINT"; version: number; created_at: string; include_memo: boolean; include_photos: boolean };
export type MeetingExportInput = { version: number; /** APPLICATION이면 저장된 교내 신청서 PDF, 기본은 회의자료 */ document?: "MATERIAL" | "APPLICATION"; kind?: "PDF" | "PRINT"; include_memo?: boolean; include_photos?: boolean };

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

/** 교내 명렬 시연 API(/local/api/roster)의 미리보기 한 줄 */
export type LocalRosterRow = { grade: number; classroom: number; number: number; name: string; has_photo: boolean };
/** 미리보기에서 걸린 문제: slot은 [학년, 반, 번호] */
export type LocalRosterIssue = { slot: [number, number, number]; code: "NAME_MISMATCH" | "NOT_IN_PDF" };
export type LocalRosterPreview = {
  review_id: string;
  can_commit: boolean;
  students: number;
  photos: number;
  rows: LocalRosterRow[];
  issues: LocalRosterIssue[];
};
export type LocalRosterSaved = { saved: number; photos_imported: number };

/** 학생 한 명 등록(POST /api/lifecycle/roster). 학생 ID는 클라이언트가 만들고, 같은 값으로 다시 보내도 중복 등록되지 않는다. */
export type StudentRosterEntry = {
  student_id: string;
  school_id: string;
  academic_year: number;
  grade: number;
  class_no: number;
  student_no: number;
  /** 선택. 신규 학생은 생략하면 '학생'이 된다. */
  name?: string;
  valid_from: string;
  /** 선택. 생략하면 기존 사진을 유지한다. PNG/JPEG, 200KiB 이하 */
  photo?: { mime: "image/png" | "image/jpeg"; content_base64: string };
};

/** 직무 구분(학교 역할)별 권한 정책. 저장할 때는 읽은 version을 그대로 보내고, 다르면 409다. */
export type CrisisAlertMode = "DEFAULT" | "ALL" | "NONE";
export type RolePolicyInput = {
  student_record_scope: StudentRecordScope;
  can_write_observations: boolean;
  can_convene_meetings: boolean;
  crisis_alert_mode: CrisisAlertMode;
  version: number;
};
export type RolePolicy = Omit<RolePolicyInput, never> & { school_role: SchoolRole };

/** 학교 고정 역할(RBAC). 일반 교직원·담임·학맞통 담당자·학교 관리자 4가지이고, 학교가 만들거나 바꿀 수 없다. */
export type SchoolRole = "STAFF" | "HOMEROOM" | "SUPPORT_COORDINATOR" | "SCHOOL_ADMIN";
/** 학생 기록·진행 상황을 열람할 수 있는 범위 */
export type StudentRecordScope = "NONE" | "HOMEROOM" | "SCHOOL";
export type StaffAccess = {
  user_id: string;
  school_role: SchoolRole | null;
  student_record_scope: StudentRecordScope;
  receives_all_crisis_alerts: boolean;
  can_write_observations: boolean;
  can_convene_meetings: boolean;
};
/** 학생 목록 범위: records는 열람 권한 범위, observation은 관찰을 쓸 수 있는 교내 학생 전체 */
export type StudentListScope = "records" | "observation";
export type StudentProgress = { meeting_id: string; state: string; support_level: string | null; finalized_at: string | null };

/** 명단 없이 한 명을 발급: 계정 정보(직무·담임 반). 학교 역할은 직무에서 정해진다. */
export type StaffProvisionInput = { account: AccountIssueRequest };
export type StaffIssuedAccount = {
  user_id: string;
  login_id: string;
  state: "PENDING";
  activation_code: string;
  expires_in: number;
  duty_codes: string[];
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
  /** 명렬에 적힌 직무·담임 반을 서버가 검증해 만든 발급용 계정. 줄에 문제가 있으면 null이다. */
  account: AccountIssueRequest | null;
  student_record_scope: StudentRecordScope | null;
  selectable: boolean;
  errors: StaffImportError[];
};
export type StaffImportPreview = { rows: StaffImportRow[]; row_count: number; selectable_count: number };
export const STAFF_BATCH_MAX = 100;
export type StaffBatchRow = { row_id: string; account: AccountIssueRequest };
export type StaffBatchAccount = StaffIssuedAccount & { row_id: string };
/** 교직원 계정 일괄 정지·재개·삭제(최대 100명). 계정별 결과를 돌려준다. */
export type StaffAccountBatchAction = "suspend" | "resume" | "delete";
export const STAFF_ACCOUNT_BATCH_MAX = 100;
export type StaffAccountBatchFailureCode = "NOT_FOUND" | "STATE_CONFLICT" | "ACCOUNT_SUSPENSION_REQUIRED";
export type StaffAccountBatchResult = {
  batch_id: string;
  results: ({ user_id: string; ok: true } | { user_id: string; ok: false; code: StaffAccountBatchFailureCode })[];
};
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
export type ObservationPlace = "CLASSROOM" | "HALLWAY" | "CAFETERIA" | "HEALTH_ROOM" | "PLAYGROUND" | "RESTROOM" | "SCHOOL_WALL" | "AUDITORIUM" | "OTHER";
export type ObservationRequest = {
  /** 담당 학생 목록에서 고른 학생. 있으면 `student`는 보내지 않는다. */
  student_id?: string;
  student?: ObservationStudent;
  item_codes: string[];
  strength_codes: string[];
  intensity?: ObservationIntensity | null;
  place?: ObservationPlace | null;
  /** 장소가 OTHER일 때만 보낸다(공백 제외 1~100자). 다른 장소에서는 생략한다. */
  place_other?: string | null;
  /** 사진 한 장(Base64). 생략하면 사진 없이 저장하고, 수정에서는 생략=유지·null=제거다. */
  photo?: { mime: "image/jpeg" | "image/png"; content_base64: string } | null;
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
  /** DOMAIN: 같은 영역끼리 합산, ALL: 여러 영역을 고른 관찰도 한 번만 센다 */
  match_by: "DOMAIN" | "ALL";
  /** 강도별로 알림이 되려면 필요한 기록 횟수(약 ≥ 중 ≥ 강 ≥ 1, 같아도 된다) */
  low_count: number;
  medium_count: number;
  high_count: number;
  /** 끄면 같은 교직원의 가장 강한 한 건만 인정한다 */
  allow_repeat: boolean;
  window_days: number;
  crisis_immediate: boolean;
};

/** 학년별 설정(GET /api/school/grade-settings). 색은 #RRGGBB 대문자, 미설정이면 null. */
export type SchoolGradeSetting = { grade: number; uniform_color: string | null };

/** 교육청 담당 대시보드 요약. office_code가 null이면 학교 검색·추가를 할 수 없다. */
export type EducationOverview = { office_code: string | null; school_count?: number };
/** NEIS 학교 검색 결과. school_level이 null이면 초·중·고 외라 등록할 수 없다. */
export type NeisSchool = {
  neis_code: string;
  name: string;
  office_code: string;
  kind: string;
  school_level: "ELEMENTARY" | "MIDDLE" | "HIGH" | null;
  school_type: string | null;
  support_office: string | null;
  address: string | null;
  registered: boolean;
};
export type AddedSchool = { school_id: string; name: string; school_level: string; neis_code: string; office_code: string };

export type LoginIdSuggestion = { suggested_login_id: string };

/** 학생별 관찰 기록 한 건(GET /api/students/{id}/observations). 작성자 정보는 내려오지 않는다. */
export type ObservationRecord = {
  id: string;
  student_id: string;
  academic_year: number;
  item_codes: string[];
  strength_codes: string[];
  intensity: string | null;
  place: string | null;
  place_other?: string | null;
  has_photo?: boolean;
  /** 사진이 있어도 학교망 밖에서는 null이다. */
  photo_id?: string | null;
  memo: string;
  created_at: string;
  /** 내 기록(GET /api/observations/mine)에서만 온다. 수정·삭제할 때 그대로 보낸다. */
  version?: number;
};
/** 내 기록 수정(PUT /api/observations/{id}). 학생 정보는 보내지 않고, 항목·강점·장소·강도·메모는 전체를 바꾼다. */
export type ObservationUpdate = Omit<ObservationRequest, "student_id" | "student"> & { version: number };
export type ObservationRecordList = { rows: ObservationRecord[]; has_more: boolean };
export const OBSERVATION_PAGE = 50;
