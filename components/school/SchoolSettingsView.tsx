"use client";

import { MeetingSettingsView } from "@/components/support/MeetingSettingsView";
import { GradeSettingsView } from "./GradeSettingsView";
import { RolePermissionsView } from "./RolePermissionsView";
import { PageHeader } from "@/components/ui/PageHeader";

const LINKS = [
  ["#meeting-settings", "회의 설정"],
  ["#grade-colors", "학년별 색상 설정"],
  ["#permissions", "직무별 권한"],
] as const;

/** 학교 단위 설정(회의·학년 색상·직무별 권한)을 한 화면에 모았다. */
export function SchoolSettingsView() {
  return (
    <>
      <PageHeader title="학교 설정" description="사례회의, 학년 색상, 직무별 권한을 한곳에서 정해요." />
      <nav aria-label="설정 바로가기" className="flex flex-wrap gap-2">
        {LINKS.map(([href, label]) => (
          <a key={href} href={href} className="inline-flex h-9 items-center rounded-full border border-line bg-surface px-3.5 text-[13px] font-semibold text-ink hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand">{label}</a>
        ))}
      </nav>
      <MeetingSettingsView embedded />
      <GradeSettingsView embedded />
      <RolePermissionsView embedded />
    </>
  );
}
