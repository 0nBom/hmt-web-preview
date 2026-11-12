import type { IssueCode } from "./types";

export const slotLabel = ([grade, classroom, number]: [number, number, number]) =>
  `${grade}학년 ${classroom}반 ${number}번`;

export const ISSUE_TEXT: Record<IssueCode, { title: string; help: string }> = {
  NAME_MISMATCH: {
    title: "이름이 서로 달라요",
    help: "PDF 명단과 XLSX 사진 캡션의 성명이 같은 자리에서 다릅니다. 어느 쪽이 맞는지 직접 확인해 주세요.",
  },
  NOT_IN_PDF: {
    title: "PDF 명단에 없는 자리예요",
    help: "XLSX에는 있지만 PDF 명단에는 없는 학생이에요. 전학·번호 변경 여부를 확인해 주세요.",
  },
};

export const fileSizeLabel = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MiB` : `${Math.max(1, Math.round(bytes / 1024))} KiB`;
