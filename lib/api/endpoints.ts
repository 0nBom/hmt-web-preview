import { del, get, getForFile, patch, post, postForFile, postForm, put } from "./http";
import type { MeetingApplicationForm,
  AppHandoff, ObservationRecordList, AccountDetail, AccountProfileInput, AddedSchool, LoginIdSuggestion, EducationOverview, NeisSchool, SchoolGradeSetting, EducationStatsQuery, MeetingCandidateCriteria, MeetingPolicy, PasskeyVerified, AssertionOptions, AssertionRequest, IssuedActivationRequest, RegistrationOptions, RegistrationRequest } from "./types";
import type {
  AccountCode, CrisisAlertPage, AccountContact, AccountIssued, AccountIssueRequest, AccountPage, AccountState, AccountStatus,
  Duty, IssuedSchoolAdmin, LoginRequest, Me, Meeting, MeetingCreate, MeetingEdit, MeetingExport, MeetingExportInput,
  MeetingFinalize, MeetingListPage, MeetingSummary, ObservationPage, School, SchoolOverview, Session, StudentRecord,
  LocalRosterPreview, LocalRosterSaved, RolePolicy, RolePolicyInput, SchoolRole, StudentRosterEntry, StudentSummary,
  StaffAccess, StaffAccountBatchAction, StaffAccountBatchResult, StaffBatchResult, StaffBatchRow, StaffImportPreview, StaffIssuedAccount, StaffProvisionInput,
  StudentListScope, StudentProgress,
  Convocation, ConvocationInput, ConvocationNotice, MeetingCandidatePage, MeetingFromDetection, ObservationStats, ObservationStatsQuery,
  ParticipantCandidatePage, ObservationForm, ObservationRequest, ObservationRecord, ObservationUpdate, ObservationResult, CrisisAlertRequest, CrisisCreated,
} from "./types";

/**
 * 인증·세션. 로그인(POST /api/auth/login) 요청에만 body에 client: "WEB"을 넣는다.
 * 없으면 서버가 앱 기기 등록을 요구(APP_DEVICE_REQUIRED)한다. 백엔드 담당에게 들은 내용이고 OpenAPI 명세에는 없다.
 */
const WEB = { client: "WEB" } as const;
export const login = (input: LoginRequest) => post<{ state: "PRIMARY_VERIFIED" }>("/api/auth/login", { ...input, ...WEB });
export const logout = () => post<{ state: "SIGNED_OUT" }>("/api/auth/logout");
/** 관리자 비밀번호 찾기(로그인 전): 등록한 패스키로 본인을 확인하고 새 비밀번호를 정한다. 성공하면 204이고 기존 세션은 모두 끊긴다. */
export const getPasswordResetOptions = (login_id: string) => post<AssertionOptions>("/api/auth/password-reset/passkey/options", { login_id });
export const verifyPasswordReset = (input: AssertionRequest & { new_password: string }) => post<void>("/api/auth/password-reset/passkey/verify", input);
export const getPasskeyOptions = (approveTransfer = false) =>
  post<AssertionOptions>("/api/auth/passkey/options", approveTransfer ? { approve_transfer: true } : {});
export const verifyPasskey = (input: AssertionRequest) => post<PasskeyVerified>("/api/auth/passkey/verify", input);
/**
 * 민감 작업 승인 1단계: 작업과 내용을 보내면 그 작업에 묶인 패스키 챌린지를 돌려준다.
 * 비밀번호 변경은 `{ action: "PASSWORD_CHANGE", current_password, new_password }`다.
 */
export const getSecurityActionOptions = (input: { action: "PASSWORD_CHANGE"; current_password: string; new_password: string }) =>
  post<AssertionOptions>("/api/security/actions/options", input);
/** 민감 작업 승인 2단계: 패스키 확인 결과를 보낸다. 비밀번호를 바꾸면 모든 세션이 끝나서 SIGNED_OUT이 돌아온다. */
export const verifySecurityAction = (input: AssertionRequest) =>
  post<{ state: "SIGNED_OUT" | string }>("/api/security/actions/verify", input);
/** 발급받은 계정의 활성화: 아이디·일회용 코드·정한 비밀번호로 패스키 등록 옵션을 받고, 등록 결과로 마친다. */
export const getActivationOptions = (input: IssuedActivationRequest) =>
  post<RegistrationOptions>("/api/auth/activation/issued/options", input);
export const verifyActivation = (input: RegistrationRequest) =>
  post<{ state: "ACCOUNT_ACTIVATED"; next: "PASSWORD_AND_PASSKEY_LOGIN" }>("/api/auth/activation/verify", input);
export const getMyAppDevice = (signal?: AbortSignal) =>
  get<{ device: { id: string; platform: "IOS" | "ANDROID"; verified_at: string } | null }>("/api/devices/app", undefined, signal);
export const resetMyAppDevice = (deviceId: string) =>
  post<void>("/api/devices/app/reset", { device_id: deviceId });

/** 웹에서 앱 연결용 일회용 코드를 발급한다(QR로 표시). 최근 패스키 확인이 없으면 FRESH_MFA_REQUIRED. 새로 발급하면 이전 코드는 즉시 만료된다. */
export const issueAppHandoff = () => post<AppHandoff>("/api/auth/app-handoffs");
export const getSession = (signal?: AbortSignal) => get<Session>("/api/auth/session", undefined, signal);
export const getMe = (signal?: AbortSignal) => get<Me>("/api/me", undefined, signal);

/** 담당 학생 */
export const getStudents = (scope: StudentListScope = "records", signal?: AbortSignal) =>
  get<StudentSummary[]>("/api/students", { scope }, signal);
export const getStudentProgress = (id: string, signal?: AbortSignal) =>
  get<StudentProgress[]>(`/api/students/${encodeURIComponent(id)}/progress`, undefined, signal);
export const getStudent = (id: string, signal?: AbortSignal) =>
  get<StudentRecord>(`/api/students/${encodeURIComponent(id)}`, undefined, signal);

/** 학교 관리자 */
export const getOverview = (signal?: AbortSignal) => get<SchoolOverview>("/api/school-admin/overview", undefined, signal);
/** 학교가 발급·신청 때 배정할 수 있는 직무만 받는다(assignable_only). */
export const getDuties = (signal?: AbortSignal) => get<{ duties: Duty[] }>("/api/school-admin/duties", { assignable_only: true }, signal);
export type AccountQuery = { after?: string | null; limit?: number; state?: AccountState | null; q?: string | null };
export const getAccounts = (query: AccountQuery = {}, signal?: AbortSignal) =>
  get<AccountPage>("/api/school-admin/accounts", query, signal);
export const issueAccount = (input: AccountIssueRequest) => post<AccountIssued>("/api/school-admin/accounts", input);
const account = (userId: string, action: string) => `/api/school-admin/accounts/${encodeURIComponent(userId)}/${action}`;
export const suspendAccount = (userId: string) => post<AccountStatus>(account(userId, "suspend"));
/** 같은 학교에서 발급한 일반 교직원 계정 삭제. 쓴 기록은 남고 계정은 되살릴 수 없다. */
export const deleteAccount = (userId: string) => del<unknown>(`/api/school-admin/accounts/${encodeURIComponent(userId)}`);
export const resumeAccount = (userId: string) => post<AccountStatus>(account(userId, "resume"));
/** 교사의 앱 기기를 해제한다(세션·미사용 코드도 폐기). 해제 뒤 교사가 새 휴대폰에서 다시 등록해야 한다. */
export const resetStaffDevice = (userId: string) =>
  post<{ user_id: string; device_registered: boolean }>(`/api/school-admin/devices/${encodeURIComponent(userId)}/reset`);
export const reissueActivationCode = (userId: string) => post<AccountCode>(account(userId, "activation-code"));

/**
 * 학교 관리자가 활성 교직원의 30분짜리 일회용 임시 비밀번호를 발급한다. 이전 비밀번호·세션은 바로 무효가 된다.
 * 최근 120초 안에 본인 확인(패스키)을 마쳐야 하고(FRESH_MFA_REQUIRED면 재확인 창이 뜬다), 응답의 비밀번호는 이때만 볼 수 있다.
 */
export const issueTemporaryPassword = (userId: string) =>
  post<{ user_id: string; temporary_password: string; expires_in: number }>(account(userId, "temporary-password"), {});
/** 임시 비밀번호로 로그인하려다 PASSWORD_CHANGE_REQUIRED를 받은 교직원이 새 비밀번호를 정한다. 성공하면 204이고 임시 비밀번호는 폐기된다. */
export const changeTemporaryPassword = (input: { login_id: string; temporary_password: string; new_password: string }) =>
  post<void>("/api/auth/temporary-password/change", input);

/** 교직원의 학교 역할과 열람 범위. 내 것은 로그인 뒤 메뉴 판정에, 다른 교직원 것은 학교 관리자가 읽기만 한다. */
export const getMyStaffAccess = (signal?: AbortSignal) => get<StaffAccess>("/api/me/staff-access", undefined, signal);
/** 계정 상세: 연락처와 활성화 만료. 교직원은 학교 관리자가, 학교 관리자는 관할 교육청 담당이 읽는다. */
export const getAccountDetail = (userId: string, signal?: AbortSignal) =>
  get<AccountDetail>(`/api/school-admin/accounts/${encodeURIComponent(userId)}`, undefined, signal);
export const getSchoolAdminDetail = (schoolId: string, userId: string, signal?: AbortSignal) =>
  get<AccountDetail>(`/api/education-admin/schools/${encodeURIComponent(schoolId)}/admins/${encodeURIComponent(userId)}`, undefined, signal);
/** 같은 학교에서 발급한 일반 교직원의 이름·이메일·휴대전화를 함께 바꾼다. 로그인 아이디는 그대로다. */
export const updateAccountProfile = (userId: string, input: AccountProfileInput) =>
  put<AccountDetail>(`/api/school-admin/accounts/${encodeURIComponent(userId)}/profile`, input);
export const getStaffAccess = (userId: string, signal?: AbortSignal) =>
  get<StaffAccess>(`/api/school-admin/accounts/${encodeURIComponent(userId)}/staff-access`, undefined, signal);

/** 교직원 계정 발급 ① 한 명: 명단 없이 이름·연락처·이메일과 역할로 만든다. */
export const provisionStaff = (input: StaffProvisionInput) =>
  post<StaffIssuedAccount>("/api/school-admin/accounts/provision", input);
/** 교직원 계정 발급 ② 명렬(XLSX)로 미리보기 → 고른 줄을 한꺼번에 발급(최대 100명). 같은 키로 다시 보내면 중복 발급되지 않는다. */
export const previewStaffImport = (fileBase64: string) =>
  post<StaffImportPreview>("/api/school-admin/staff-imports/preview", { file_base64: fileBase64 });
export const downloadStaffImportSample = () => getForFile("/api/school-admin/staff-imports/sample");
export const batchStaffAccounts = (action: StaffAccountBatchAction, userIds: string[]) =>
  post<StaffAccountBatchResult>(`/api/school-admin/accounts/batch-${action}`, { user_ids: userIds }, { idempotent: true });
export const issueStaffBatch = (rows: StaffBatchRow[], idempotencyKey: string) =>
  post<StaffBatchResult>("/api/school-admin/accounts/batch", { rows }, { idempotencyKey });

/**
 * 학생 명렬표 올리기(개발 서버 교내 명렬 시연 API). 파일을 서버가 직접 읽는다: XLSX(셀 사진 포함)나 텍스트 PDF.
 * 미리보기로 학생 수·사진 수·불일치를 확인한 뒤, 같은 파일과 review_id로 확정한다.
 */
export const previewRoster = (form: FormData, signal?: AbortSignal) => postForm<LocalRosterPreview>("/local/api/roster/imports/preview", form, signal);
export const commitRoster = (form: FormData, signal?: AbortSignal) => postForm<LocalRosterSaved>("/local/api/roster/imports/commit", form, signal);

/** 직무 구분(일반 교직원·담임·학맞통 담당자·학교 관리자)별 권한 정책 조회·변경. */
export const getRolePolicies = (signal?: AbortSignal) => get<RolePolicy[]>("/api/school-admin/role-permissions", undefined, signal);
export const saveRolePolicy = (role: SchoolRole, input: RolePolicyInput) =>
  put<RolePolicy>(`/api/school-admin/role-permissions/${role}`, input);

/** 학교 관리자가 자기 학교 학생을 기록 열람·관찰 입력 명단에서 제외한다. 학적과 관찰·회의 기록은 남고, 반복해도 204다. */
/** 학교 관리자 전용: 학생 사진만 지운다(학생·관찰 기록은 그대로). */
export const deleteStudentPhoto = (studentId: string) => del<void>(`/api/students/${encodeURIComponent(studentId)}/photo`);
export const deleteStudent = (studentId: string) => del<void>(`/api/students/${encodeURIComponent(studentId)}`);

/** 학생 직접 등록: 학년·반·번호·이름과 사진으로 학생 한 명(이상)을 학교에 등록한다. */
export const confirmStudentRoster = (entries: StudentRosterEntry[]) =>
  post<{ ids: string[] }>("/api/lifecycle/roster", { confirmed: true, entries });

/** 교육청 담당: 관할 학교와 학교 관리자 계정 */
export const getManagedSchools = (signal?: AbortSignal) =>
  get<{ schools: School[] }>("/api/education-admin/schools", undefined, signal);
export const getSchoolAdmins = (schoolId: string, query: AccountQuery = {}, signal?: AbortSignal) =>
  get<AccountPage>(`/api/education-admin/schools/${encodeURIComponent(schoolId)}/admins`, query, signal);
export const issueSchoolAdmin = (schoolId: string, input: AccountContact) =>
  post<IssuedSchoolAdmin>(`/api/education-admin/schools/${encodeURIComponent(schoolId)}/admins`, input);

/** 관할 학교의 활성 학교 관리자에게 임시 비밀번호를 발급한다(30분 유효, 응답에서만 보인다). 최근 120초 안 본인 확인이 필요하다. */
export const issueSchoolAdminTemporaryPassword = (schoolId: string, userId: string) =>
  post<{ user_id: string; temporary_password: string; expires_in: number }>(eduAdmin(schoolId, userId, "temporary-password"), {});
const eduAdmin = (schoolId: string, userId: string, action: string) =>
  `/api/education-admin/schools/${encodeURIComponent(schoolId)}/admins/${encodeURIComponent(userId)}/${action}`;
export const suspendSchoolAdmin = (schoolId: string, userId: string) => post<AccountStatus>(eduAdmin(schoolId, userId, "suspend"));
/** 관할 학교의 학교 관리자 계정 삭제. 최근 120초 안 MFA가 필요하고, 쓴 기록은 남고 계정은 되살릴 수 없다. */
/** 관할 학교에서 제외한다. 같은 교육청 관리자 모두의 목록에서 빠지고, 학교 계정·기록은 그대로 남는다. 최근 120초 안 본인 확인이 필요하다(204). */
export const excludeManagedSchool = (schoolId: string) => del<void>(`/api/education-admin/schools/${encodeURIComponent(schoolId)}`);
export const deleteSchoolAdmin = (schoolId: string, userId: string) => del<unknown>(`/api/education-admin/schools/${encodeURIComponent(schoolId)}/admins/${encodeURIComponent(userId)}`);
export const resumeSchoolAdmin = (schoolId: string, userId: string) => post<AccountStatus>(eduAdmin(schoolId, userId, "resume"));
export const reissueSchoolAdminCode = (schoolId: string, userId: string) =>
  post<AccountCode>(eduAdmin(schoolId, userId, "activation-code"));

/** 감지 통계·회의 후보(학교 관리자) */
export const getSchoolObservationStats = (query: ObservationStatsQuery = {}, signal?: AbortSignal) =>
  get<ObservationStats>("/api/school-admin/observations/stats", query, signal);
/** 교육청 담당: 관할 학교의 관찰 통계(집계만, 학생 정보 없음) */
export const getEducationObservationStats = (query: EducationStatsQuery = {}, signal?: AbortSignal) =>
  get<ObservationStats>("/api/education-admin/observations/stats", query, signal);
export const getMeetingCandidates = (after?: string | null, signal?: AbortSignal) =>
  get<MeetingCandidatePage>("/api/school-admin/meeting-candidates", { after }, signal);
export const createMeetingFromDetection = (input: MeetingFromDetection, idempotencyKey: string) =>
  post<Meeting>("/api/meetings/from-detection", input, { idempotencyKey });

/** 회의 소집: 일정·장소·참석자를 저장하면 참석자에게 알림이 간다. 같은 키로 다시 보내면 알림을 다시 보내지 않는다. */
export const getMeetingConvocation = (id: string, signal?: AbortSignal) =>
  get<Convocation>(`/api/meetings/${encodeURIComponent(id)}/convocation`, undefined, signal);
export const saveMeetingConvocation = (id: string, input: ConvocationInput, idempotencyKey: string) =>
  put<ConvocationNotice>(`/api/meetings/${encodeURIComponent(id)}/convocation`, input, { idempotencyKey });
/** 초안·예정 회의를 종료한다. 자료와 소집의 버전을 함께 확인한다. */
export const endMeeting = (id: string, version: number, convocationVersion: number) =>
  post<void>(`/api/meetings/${encodeURIComponent(id)}/end`, { version, convocation_version: convocationVersion });
export const cancelMeetingConvocation = (id: string, version: number, idempotencyKey: string) =>
  post<ConvocationNotice>(`/api/meetings/${encodeURIComponent(id)}/convocation/cancel`, { version }, { idempotencyKey });
export const getParticipantCandidates = (after?: string | null, signal?: AbortSignal) =>
  get<ParticipantCandidatePage>("/api/meeting-participant-candidates", { after }, signal);

/** 관찰 기록 */
export const getObservations = (query: { before?: string | null; limit?: number } = {}, signal?: AbortSignal) =>
  get<ObservationPage>("/api/observations", query, signal);

/** 관찰 입력 */
export const getObservationForm = (signal?: AbortSignal) => get<ObservationForm>("/api/observation-form", undefined, signal);
export const createObservation = (input: ObservationRequest, idempotencyKey: string) =>
  post<ObservationResult>("/api/observations", input, { idempotencyKey });
/** 내가 쓴 관찰 기록 수정. 다른 곳에서 먼저 바뀌었으면 409다. */
export const updateObservation = (id: string, input: ObservationUpdate) =>
  put<ObservationRecord>(`/api/observations/${encodeURIComponent(id)}`, input);
/** 내가 쓴 관찰 기록 삭제. 성공하면 204다. */
export const deleteObservation = (id: string, version: number) =>
  del<void>(`/api/observations/${encodeURIComponent(id)}?version=${encodeURIComponent(String(version))}`);
export const createCrisisAlert = (input: CrisisAlertRequest) => post<CrisisCreated>("/api/me/crisis-alerts", input);

/** 위기 알림 */
export const getCrisisAlerts = (query: { before?: string | null; limit?: number } = {}, signal?: AbortSignal) =>
  get<CrisisAlertPage>("/api/me/crisis-alerts", query, signal);
export const acknowledgeCrisisAlert = (id: string) =>
  post<{ id?: string; acknowledged_at?: string }>(`/api/me/crisis-alerts/${encodeURIComponent(id)}/ack`);

/** 사례회의 */
export const getMeetings = (
  query: {
    grade?: number | null; class_no?: number | null; student_no?: number | null; name?: string | null;
    /** 확정 회의만 조회. true는 지원 필요, false는 관찰 유지·지원 없음, 생략하면 초안도 포함 */
    support_required?: boolean | null;
    limit?: number; offset?: number;
  } = {},
  signal?: AbortSignal,
) => get<MeetingListPage>("/api/meetings", query, signal);
/** 서버는 한 번에 최대 100건만 주므로 next_offset이 없을 때까지 이어서 읽는다. 집계(finalized_support_counts)는 첫 응답 값을 쓴다. */
export async function getAllMeetings(query: Parameters<typeof getMeetings>[0] = {}, signal?: AbortSignal): Promise<MeetingListPage> {
  let offset: number | null = 0;
  const meetings: MeetingSummary[] = [];
  let counts: MeetingListPage["finalized_support_counts"];
  // 오프셋이 어긋나 무한히 돌지 않도록 상한(2만 건)을 둔다.
  for (let page = 0; offset !== null && page < 200; page += 1) {
    const r: MeetingListPage = await getMeetings({ ...query, limit: 100, offset }, signal);
    meetings.push(...r.meetings);
    counts ??= r.finalized_support_counts;
    offset = r.next_offset != null && r.next_offset > offset ? r.next_offset : null;
  }
  return { meetings, next_offset: null, finalized_support_counts: counts };
}
export const getMeeting = (id: string, signal?: AbortSignal) =>
  get<Meeting>(`/api/meetings/${encodeURIComponent(id)}`, undefined, signal);
export const createMeeting = (input: MeetingCreate) => post<Meeting>("/api/meetings", input, { idempotent: true });
export const editMeeting = (id: string, input: MeetingEdit) => patch<Meeting>(`/api/meetings/${encodeURIComponent(id)}`, input);
export const refreshMaterial = (id: string, version: number) =>
  post<Meeting>(`/api/meetings/${encodeURIComponent(id)}/material`, { version });
/**
 * 회의 시작: 시작 시각을 기록하고 교내 신청서를 학생 정보·회의 사유·시작일로 채워 돌려준다.
 * 소집 권한이 필요하고, 이미 종료한 회의는 409다. 다시 불러도 최초 시작 시각이 유지된다.
 */
export const startMeeting = (id: string) =>
  post<{ meeting_id: string; started_at: string; application_form?: MeetingApplicationForm | null }>(`/api/meetings/${encodeURIComponent(id)}/start`, {});
export const finalizeMeeting = (id: string, input: MeetingFinalize) =>
  post<Meeting>(`/api/meetings/${encodeURIComponent(id)}/finalize`, input);
/** PDF를 받는다. 메모·사진은 기본으로 빼고, 넣으려면 같은 학교의 meeting.include_sensitive 권한이 더 필요하다. */
export const exportMeeting = (id: string, input: MeetingExportInput) =>
  postForFile(`/api/meetings/${encodeURIComponent(id)}/exports`, input);
export const attachMeetingPhoto = (id: string, input: { version: number; mime: "image/png" | "image/jpeg"; content_base64: string; caption?: string }) =>
  post<{ id: string; version: number }>(`/api/meetings/${encodeURIComponent(id)}/photos`, input);
export const getMeetingExports = (id: string, signal?: AbortSignal) =>
  get<{ exports: MeetingExport[] }>(`/api/meetings/${encodeURIComponent(id)}/exports`, undefined, signal);


/** 학교 관리자: 회의 정책·권한 위임 */
export const getMeetingPolicy = (signal?: AbortSignal) => get<MeetingPolicy>("/api/school-admin/meeting-policy", undefined, signal);
export const saveMeetingPolicy = (input: MeetingPolicy) => put<MeetingPolicy>("/api/school-admin/meeting-policy", input);

/**
 * 계정 목록을 `next_after`가 없을 때까지 이어서 받는다(한 번에 최대 100개). 너무 많으면 maxPages에서 멈추고 truncated로 알린다.
 * 같은 커서가 반복되거나 빈 페이지가 오면 멈춘다(무한 반복 방지).
 */
export async function listAllAccounts(
  fetchPage: (after: string | null) => Promise<AccountPage>,
  maxPages = 20,
): Promise<{ accounts: AccountPage["accounts"]; truncated: boolean }> {
  const accounts: AccountPage["accounts"] = [];
  let after: string | null = null;
  for (let i = 0; i < maxPages; i += 1) {
    const page: AccountPage = await fetchPage(after);
    accounts.push(...page.accounts);
    if (!page.next_after || page.next_after === after || page.accounts.length === 0) return { accounts, truncated: false };
    after = page.next_after;
  }
  return { accounts, truncated: true };
}

/** 사례회의 후보 감지 기준 */
export const getCandidateCriteria = (signal?: AbortSignal) =>
  get<MeetingCandidateCriteria>("/api/school-admin/meeting-candidates/criteria", undefined, signal);
export const saveCandidateCriteria = (input: MeetingCandidateCriteria) =>
  put<MeetingCandidateCriteria>("/api/school-admin/meeting-candidates/criteria", input);

export const getGradeSettings = (signal?: AbortSignal) => get<{ grades: SchoolGradeSetting[] }>("/api/school/grade-settings", undefined, signal);
export const saveGradeColor = (grade: number, uniform_color: string | null) =>
  patch<SchoolGradeSetting>(`/api/school-admin/grade-settings/${grade}`, { uniform_color });

/** 교육청 담당: 담당 시도교육청 소속 학교를 NEIS에서 찾아(이름 2자 이상) 추가한다. 추가는 최근 패스키 확인이 필요하다. */
export const getEducationOverview = (signal?: AbortSignal) => get<EducationOverview>("/api/education-admin/overview", undefined, signal);
export const searchNeisSchools = (name: string, signal?: AbortSignal) =>
  get<{ office_code: string; schools: NeisSchool[] }>("/api/education-admin/school-search", { name }, signal);
export const addSchool = (neis_code: string) => post<AddedSchool>("/api/education-admin/schools", { neis_code });

/** 계정 발급 전에 쓸 아이디 후보 하나. 발급 전에는 예약되지 않으니 그사이 다른 계정이 가져가면 발급이 LOGIN_ID_UNAVAILABLE로 거절된다. */
export const suggestStaffLoginId = () => get<LoginIdSuggestion>("/api/school-admin/accounts/login-id-suggestion");
export const suggestSchoolAdminLoginId = (schoolId: string) =>
  get<LoginIdSuggestion>(`/api/education-admin/schools/${encodeURIComponent(schoolId)}/admins/login-id-suggestion`);

/** 학생의 현재 학년도 관찰 기록(최신순). 학교 관리자·학맞통 담당자는 학교 전체, 담임은 담당 반 학생만 열 수 있다. 작성자는 응답에 없다. */
export const getMyObservations = (query: { limit?: number; offset?: number } = {}, signal?: AbortSignal) =>
  get<ObservationRecordList>("/api/observations/mine", query, signal);
export const getStudentObservations = (studentId: string, query: { limit?: number; offset?: number } = {}, signal?: AbortSignal) =>
  get<ObservationRecordList>(`/api/students/${encodeURIComponent(studentId)}/observations`, query, signal);
