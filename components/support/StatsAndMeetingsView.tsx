"use client";

import { DetectionsView } from "./DetectionsView";
import { MeetingsView } from "./MeetingsView";

/** 관찰 통계(감지 학생)와 사례회의 목록을 한 화면에 모았다. */
export function StatsAndMeetingsView() {
  return (
    <>
      <DetectionsView />
      <MeetingsView embedded />
    </>
  );
}
