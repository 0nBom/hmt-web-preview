import type { DetectedStudent } from "./types";

/** 감지 학생 모의 데이터. 이름은 ○로 가렸고 기록자는 직무만 둔다. */
export const STUDENTS: DetectedStudent[] = [
  {
    id: "jeong",
    name: "정○○",
    grade: 1,
    classNo: 4,
    number: 8,
    reason: "위기 C02 · 즉시 알림",
    area: "C",
    staffCount: 1,
    days: 1,
    crisis: {
      code: "C02",
      title: "자살 관련 언급",
      flow: "상담교사·관리자에게 전달 · 상담교사 확인함, 면담 중 · 긴급 사례회의 필요",
    },
    materialPeriod: "11월 3일 ~ 11월 6일",
    materialCreated: "11월 6일 07:50",
    records: [
      { code: "C02", label: "자살 관련 언급", place: "복도", date: { m: 11, d: 5 }, role: "교과 교사", memo: "친구에게 \"다 그만두고 싶다\"고 말했다는 것을 전해 들음." },
      { code: "E03", label: "불안·긴장", place: "교실", intensity: "상", date: { m: 11, d: 4 }, role: "담임", memo: "수업 중 손을 떨고 눈을 마주치지 못함." },
    ],
    strengths: [],
    history: [
      { year: "1학년 (올해)", text: "이번이 올해 첫 사례회의", short: "위기 C02 · 회의 대기" },
    ],
  },
  {
    id: "kim",
    name: "김○○",
    grade: 2,
    classNo: 3,
    number: 12,
    reason: "E 정서 · 교직원 3명 · 14일",
    area: "E",
    staffCount: 3,
    days: 14,
    materialPeriod: "10월 6일 ~ 11월 5일",
    materialCreated: "11월 5일 14:20",
    records: [
      { code: "E04", label: "자기비하 말", place: "교실", date: { m: 11, d: 3 }, role: "방과후 강사", memo: "\"나는 뭘 해도 안 돼요\"라고 혼잣말을 함." },
      { code: "E01", label: "위축·표정 어두움", place: "교실", intensity: "중", date: { m: 10, d: 14 }, role: "교과 교사", memo: "모둠 활동에서 의견을 내지 않고 고개를 숙임." },
      { code: "B03", label: "또래 고립", place: "급식실", date: { m: 10, d: 10 }, role: "급식 담당", memo: "혼자 식사하고 먼저 일어남." },
      { code: "E03", label: "불안·긴장", place: "보건실", intensity: "중", date: { m: 10, d: 6 }, role: "보건 교사", memo: "복통을 호소하며 방문, 시험 이야기에 긴장함." },
    ],
    strengths: [
      { code: "S02", label: "관심·재능 분야", detail: "게임 개발 동아리에서 적극적", role: "교과 교사", date: { m: 10, d: 18 } },
      { code: "S03", label: "따르는 어른 있음", detail: "상세는 기록자에게 확인", role: "교과 교사", date: { m: 10, d: 18 } },
    ],
    history: [
      { year: "2학년 (올해)", text: "이번이 올해 첫 사례회의", short: "E 정서 감지 · 회의 대기" },
      { year: "1학년 (2025)", text: "5월 사례회의 · 2 선별 결정 · 주 1회 상담, 모둠 활동 짝 배정 → 12월 종결 (목표 달성)", short: "2 선별 → 12월 종결" },
    ],
  },
  {
    id: "yun",
    name: "윤○○",
    grade: 3,
    classNo: 2,
    number: 21,
    reason: "H01 결석·지각 · 교직원 4명",
    area: "H",
    staffCount: 4,
    days: 14,
    materialPeriod: "10월 12일 ~ 11월 11일",
    materialCreated: "11월 11일 15:05",
    records: [
      { code: "H01", label: "결석·지각", place: "교실", date: { m: 11, d: 10 }, role: "담임", memo: "이번 주 지각 3회, 사유를 말하지 않음." },
      { code: "H02", label: "수면 부족 모습", place: "교실", date: { m: 11, d: 3 }, role: "교과 교사", memo: "수업 중 자주 엎드림." },
      { code: "H01", label: "결석·지각", place: "교문", date: { m: 10, d: 27 }, role: "생활지도 교사", memo: "등교 시각이 점점 늦어짐." },
    ],
    strengths: [
      { code: "S01", label: "책임감", detail: "학급 일을 맡아서 함", role: "담임", date: { m: 10, d: 20 } },
    ],
    history: [
      { year: "3학년 (올해)", text: "이번이 올해 첫 사례회의", short: "H 건강 감지 · 회의 예정" },
      { year: "2학년 (2025)", text: "지원 이력 없음", short: "지원 이력 없음" },
    ],
  },
  {
    id: "lee",
    name: "이○○",
    grade: 1,
    classNo: 2,
    number: 15,
    reason: "L 학습 · 교직원 3명",
    area: "L",
    staffCount: 3,
    days: 21,
    priorTier: 2,
    materialPeriod: "10월 20일 ~ 11월 17일",
    materialCreated: "11월 17일 13:40",
    records: [
      { code: "L02", label: "과제 미제출", place: "교실", date: { m: 11, d: 12 }, role: "교과 교사", memo: "두 주 연속 과제를 내지 않음." },
      { code: "L01", label: "수업 참여 저조", place: "교실", intensity: "중", date: { m: 11, d: 2 }, role: "담임", memo: "질문에 답하지 않고 필기를 멈춤." },
      { code: "L02", label: "과제 미제출", place: "교실", date: { m: 10, d: 21 }, role: "교과 교사", memo: "수행평가 제출 기한을 넘김." },
    ],
    strengths: [
      { code: "S02", label: "관심·재능 분야", detail: "그림 그리기를 좋아함", role: "담임", date: { m: 11, d: 5 } },
      { code: "S04", label: "또래 관계", detail: "친한 친구 두 명", role: "담임", date: { m: 11, d: 5 } },
      { code: "S01", label: "책임감", detail: "맡은 청소를 끝까지 함", role: "담임", date: { m: 11, d: 6 } },
    ],
    history: [
      { year: "1학년 (올해)", text: "9월 사례회의 · 2 선별 결정 · 주 1회 학습 멘토링 → 지원 중", short: "2 선별 · 지원 중" },
    ],
  },
  {
    id: "park",
    name: "박○○",
    grade: 2,
    classNo: 4,
    number: 5,
    reason: "F 가정 · 교직원 3명",
    area: "F",
    staffCount: 3,
    days: 21,
    priorTier: 2,
    materialPeriod: "10월 20일 ~ 11월 17일",
    materialCreated: "11월 17일 13:45",
    records: [
      { code: "F01", label: "준비물·급식비 미납", place: "행정실", date: { m: 11, d: 9 }, role: "행정 담당", memo: "급식비 미납 안내 후에도 연락이 닿지 않음." },
      { code: "F02", label: "보호자 연락 어려움", place: "교무실", date: { m: 10, d: 30 }, role: "담임", memo: "보호자 전화가 두 번 연결되지 않음." },
      { code: "H03", label: "위생 상태", place: "교실", date: { m: 10, d: 24 }, role: "보건 교사", memo: "같은 옷을 며칠째 입고 옴." },
    ],
    strengths: [
      { code: "S03", label: "따르는 어른 있음", detail: "상담교사를 자주 찾음", role: "담임", date: { m: 11, d: 4 } },
    ],
    history: [
      { year: "2학년 (올해)", text: "6월 사례회의 · 2 선별 결정 · 복지 연계 → 지원 중", short: "2 선별 · 지원 중" },
    ],
  },
];

export const studentById = (id: string) => STUDENTS.find((s) => s.id === id) ?? null;
