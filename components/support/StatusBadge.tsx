import { Badge } from "@/components/ui/Badge";
import { type MeetingKind, type StudentStatus } from "@/lib/support/meetings";

const TIER_NAME = { 1: "보편", 2: "선별", 3: "집중" } as const;

/** 학생의 회의 상태 배지 */
export function StatusBadge({ status }: { status: StudentStatus }) {
  switch (status.kind) {
    case "waiting":
      return <Badge tone="danger">회의 대기</Badge>;
    case "scheduled":
      return <Badge tone="warn">회의 예정 {status.date}</Badge>;
    case "supporting":
      return <Badge tone="info">지원 중 · {TIER_NAME[status.tier]}</Badge>;
    case "kept":
      return <Badge tone="neutral">관찰 유지</Badge>;
  }
}

export function KindBadge({ kind }: { kind: MeetingKind }) {
  return kind === "urgent" ? (
    <Badge tone="danger">긴급</Badge>
  ) : kind === "first" ? (
    <Badge tone="info">첫 회의</Badge>
  ) : (
    <Badge tone="neutral">재회의</Badge>
  );
}

/** 상태를 한 줄 글로 */
export function statusText(status: StudentStatus): string {
  switch (status.kind) {
    case "waiting":
      return "회의 대기";
    case "scheduled":
      return `회의 예정 ${status.date}`;
    case "supporting":
      return `지원 중 · ${TIER_NAME[status.tier]}`;
    case "kept":
      return "관찰 유지";
  }
}

export function tierText(status: StudentStatus): string {
  switch (status.kind) {
    case "supporting":
      return `${status.tier} ${TIER_NAME[status.tier]} (지원 중)`;
    case "kept":
      return "관찰 유지";
    case "scheduled":
      return "미정 (회의 예정)";
    case "waiting":
      return "미정 (회의 전)";
  }
}
