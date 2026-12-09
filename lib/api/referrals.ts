import { get, getForFile, post, postForFile, put } from "./http";

export type ReferralPrefill = {
  school_name: string; school_level: string; student_name: string; grade: number; class_no: number; submitted: boolean;
};
export type ReferralPayload = Record<
  | "establishment" | "department" | "department_head" | "office_phone" | "birth_date" | "gender"
  | "student_phone" | "guardian_phone" | "address" | "family_other" | "student_other" | "academic_other"
  | "emotional_other" | "care_other" | "economic_other" | "difficulty_other" | "school_service_detail"
  | "consenter" | "opinion" | "request_other", string
> & Record<
  | "benefits" | "family" | "student_status" | "academic" | "emotional" | "care" | "economic" | "school_services"
  | "request_academic" | "request_emotional" | "request_care" | "request_economic" | "request_misc", string[]
> & { consent: boolean };
/** REQUESTED: 학교가 보내 아직 교육청이 확인하지 않음 · CONFIRMED: 교육청이 접수를 확인함 */
export type ReferralStatus = "REQUESTED" | "CONFIRMED";
export type ReferralReceipt = { id: string; school_name: string; submitted_at: string; confirmed_at?: string | null; status?: ReferralStatus };
/** 학교의 임시 저장본. 처음 쓰는 회의는 version 0, form null이다. */
export type ReferralDraft = { version: number; updated_at: string | null; form: ReferralPayload | null };
const meeting = (id: string) => `/api/meetings/${encodeURIComponent(id)}`;
const inbox = "/api/education-admin/referrals";

export const fetchReferralForm = (id: string, signal?: AbortSignal) =>
  get<ReferralPrefill>(`${meeting(id)}/referral-form`, undefined, signal);
export const submitReferral = (id: string, form: ReferralPayload) =>
  post<ReferralReceipt>(`${meeting(id)}/referral`, form);
export const fetchReferralDraft = (id: string, signal?: AbortSignal) =>
  get<ReferralDraft>(`${meeting(id)}/referral/draft`, undefined, signal);
/** 읽은 version을 그대로 보낸다. 그 사이 다른 곳에서 저장했다면 409다. 저장하면 새 version을 돌려준다. */
export const saveReferralDraft = (id: string, version: number, form: ReferralPayload) =>
  put<ReferralDraft>(`${meeting(id)}/referral/draft`, { version, form });
export const downloadReferral = (id: string, form: ReferralPayload) =>
  postForFile(`${meeting(id)}/referral/pdf`, form);
export const fetchReferralInbox = async (signal?: AbortSignal) =>
  (await get<{ referrals: ReferralReceipt[] }>(inbox, undefined, signal)).referrals;
/** 접수된 의뢰서 PDF(전송 당시 내용과 제출일). 확인 상태는 그대로 유지된다. */
export const downloadReceivedReferral = (id: string) => getForFile(`${inbox}/${encodeURIComponent(id)}/pdf`);
/** 교육청이 접수를 확인한다. 이미 확인했으면 처음 확인한 시각 그대로 같은 결과를 돌려준다. */
export const confirmReferral = (id: string) => post<ReferralReceipt>(`${inbox}/${encodeURIComponent(id)}/confirm`);
export const fetchReferralDetail = (id: string, signal?: AbortSignal) =>
  get<ReferralReceipt & { form: ReferralPrefill & ReferralPayload }>(`${inbox}/${encodeURIComponent(id)}`, undefined, signal);
