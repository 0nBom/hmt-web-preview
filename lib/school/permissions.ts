/**
 * 학교 안에서 역할에 체크해 줄 수 있는 권한 목록(TF 회의 자료의 대시보드·위기 알림 구조 기준).
 * 교직원별 입력 건수를 보는 권한은 두지 않는다(업무 평가에 쓰지 않는 원칙).
 */
export const PERMISSION_GROUPS = [
  {
    id: "observation",
    label: "관찰 기록",
    permissions: [
      { id: "observation.create", label: "관찰 기록 입력", description: "앱에서 학생 관찰을 기록해요." },
      { id: "observation.own", label: "내 기록 보기", description: "내가 입력한 기록과 그 학생의 지원 상황을 봐요." },
    ],
  },
  {
    id: "view",
    label: "학생·학급 열람",
    permissions: [
      { id: "class.view", label: "학급 현황 열람", description: "맡은 학급의 영역별 건수·강점·지원 단계만 봐요(제한 열람)." },
      { id: "school.view", label: "학교 대시보드 열람", description: "학교 전체 감지 알림과 지원 대상을 봐요." },
      { id: "record.detail", label: "관찰 기록 원문 열람", description: "지원팀으로서 기록 원문과 강점·보호요인을 봐요. 열람은 모두 기록돼요." },
      { id: "student.photo", label: "학생 사진 열람", description: "검수를 마친 학생 사진을 봐요." },
    ],
  },
  {
    id: "crisis",
    label: "위기 알림 수신",
    permissions: [
      { id: "crisis.selfharm", label: "자해·자살 관련 (C01·C02)", description: "즉시 알림을 받고, 미확인이면 재알림이 와요." },
      { id: "crisis.abuse", label: "학대·방임·성 관련 피해 의심 (C03~C05)", description: "즉시 알림을 받고 신고·회의 소집을 해요." },
      { id: "crisis.violence", label: "학교폭력 피해 진술 (C06)", description: "즉시 알림을 받아요." },
      { id: "crisis.missing", label: "가출·연락 두절 (C07)", description: "즉시 알림을 받아요." },
    ],
  },
  {
    id: "support",
    label: "지원 관리",
    permissions: [
      { id: "support.tier", label: "지원 단계 결정", description: "회의에서 정한 1 보편·2 선별·3 집중을 기록해요." },
      { id: "support.assign", label: "담당자 배정", description: "지원 대상 학생의 담당자를 정해요." },
      { id: "support.meeting", label: "사례회의 소집", description: "사례회의를 열고 지원계획을 기록해요." },
      { id: "detection.config", label: "감지 기준 조정", description: "몇 명이 며칠 안에 기록하면 알릴지 정해요." },
    ],
  },
  {
    id: "school",
    label: "학교 관리",
    permissions: [
      { id: "roster.manage", label: "명렬표 등록", description: "PDF·XLSX 명렬표를 올려 학생 명단을 등록해요." },
      { id: "staff.manage", label: "교직원 계정·역할 관리", description: "교직원 계정을 발급하고 역할을 만들어 지정해요." },
      { id: "audit.view", label: "열람 기록 조회", description: "누가 어떤 정보를 열람했는지 확인해요." },
    ],
  },
] as const;

export type PermissionId = (typeof PERMISSION_GROUPS)[number]["permissions"][number]["id"];

export const ALL_PERMISSIONS: readonly PermissionId[] = PERMISSION_GROUPS.flatMap((g) =>
  g.permissions.map((p) => p.id),
);

const PERMISSION_SET: ReadonlySet<string> = new Set(ALL_PERMISSIONS);
export const isPermissionId = (value: unknown): value is PermissionId =>
  typeof value === "string" && PERMISSION_SET.has(value);

export const PERMISSION_LABEL: Record<PermissionId, string> = Object.fromEntries(
  PERMISSION_GROUPS.flatMap((g) => g.permissions.map((p) => [p.id, p.label])),
) as Record<PermissionId, string>;
