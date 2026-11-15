import type { PermissionId } from "./permissions";

export type RoleTemplate = {
  /** 템플릿 식별자. 학교마다 이 템플릿으로 만든 역할에 template_key로 남는다. */
  key: string;
  name: string;
  description: string;
  permissions: PermissionId[];
};

/**
 * 모든 학교에 처음부터 공통으로 제공되는 역할 템플릿.
 * 학교마다 복사본이 만들어지므로 학교에서 권한을 고치거나 삭제할 수 있고,
 * 삭제해도 "기본 역할 추가"로 다시 가져올 수 있다.
 */
export const ROLE_TEMPLATES: readonly RoleTemplate[] = [
  {
    key: "general-teacher",
    name: "일반 교사",
    description: "관찰 기록을 입력하고 내 기록을 확인해요.",
    permissions: ["observation.create", "observation.own"],
  },
  {
    key: "homeroom-teacher",
    name: "담임 교사",
    description: "맡은 학급 현황을 제한 열람하고, 가출·연락 두절 알림을 받아요.",
    permissions: ["observation.create", "observation.own", "class.view", "crisis.missing"],
  },
  {
    key: "counselor",
    name: "상담 교사",
    description: "자해·자살 관련 위기 알림을 받고 지원팀으로 기록을 열람해요.",
    permissions: [
      "observation.create",
      "observation.own",
      "school.view",
      "record.detail",
      "crisis.selfharm",
      "support.meeting",
    ],
  },
  {
    key: "child-protection",
    name: "아동학대 전문 교사",
    description: "학대·방임·성 관련 피해 의심 알림을 받고 신고와 회의 소집을 맡아요.",
    permissions: ["school.view", "record.detail", "crisis.abuse", "support.meeting"],
  },
  {
    key: "school-violence",
    name: "학교폭력 담당 교사",
    description: "학교폭력 피해 진술 알림을 받고 사례회의를 소집해요.",
    permissions: ["school.view", "record.detail", "crisis.violence", "support.meeting"],
  },
  {
    key: "health-teacher",
    name: "보건 교사",
    description: "관찰 기록을 입력하고, 건강 관련 지원 상황을 확인해요.",
    permissions: ["observation.create", "observation.own", "school.view"],
  },
  {
    key: "vice-principal",
    name: "교감",
    description: "모든 위기 알림을 받고, 지원 단계 결정과 열람 기록 확인을 해요.",
    permissions: [
      "school.view",
      "crisis.selfharm",
      "crisis.abuse",
      "crisis.violence",
      "crisis.missing",
      "support.tier",
      "support.assign",
      "support.meeting",
      "audit.view",
    ],
  },
  {
    key: "support-team",
    name: "지원팀 담당 교사",
    description: "학교 전체 지원 대상을 보고 단계 결정·담당 배정·감지 기준 조정을 해요.",
    permissions: [
      "school.view",
      "class.view",
      "record.detail",
      "student.photo",
      "support.tier",
      "support.assign",
      "support.meeting",
      "detection.config",
    ],
  },
];
