import { get, post, postForFile } from "./http";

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
export type ReferralReceipt = { id: string; school_name: string; submitted_at: string };
const meeting = (id: string) => `/api/meetings/${encodeURIComponent(id)}`;
const inbox = "/api/education-admin/referrals";

export const fetchReferralForm = (id: string, signal?: AbortSignal) =>
  get<ReferralPrefill>(`${meeting(id)}/referral-form`, undefined, signal);
export const submitReferral = (id: string, form: ReferralPayload) =>
  post<ReferralReceipt>(`${meeting(id)}/referral`, form);
export const downloadReferral = (id: string, form: ReferralPayload) =>
  postForFile(`${meeting(id)}/referral/pdf`, form);
export const fetchReferralInbox = async (signal?: AbortSignal) =>
  (await get<{ referrals: ReferralReceipt[] }>(inbox, undefined, signal)).referrals;
export const fetchReferralDetail = (id: string, signal?: AbortSignal) =>
  get<ReferralReceipt & { form: ReferralPrefill & ReferralPayload }>(`${inbox}/${encodeURIComponent(id)}`, undefined, signal);
