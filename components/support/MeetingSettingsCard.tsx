"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { attendeeLabel, BASE_ATTENDEES } from "@/lib/support/meetings";
import { useSupportStore } from "@/lib/support/store";
import type { DetectedStudent, Meeting } from "@/lib/support/types";

const inputClass =
  "h-10 w-full rounded-[9px] border border-line bg-surface px-2.5 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand";

/** 회의 일시·장소·참석자. 바꾸면 회의 목록과 회의 진행 화면에도 그대로 반영된다. */
export function MeetingSettingsCard({ student, meeting }: { student: DetectedStudent; meeting: Meeting }) {
  const update = useSupportStore((s) => s.updateSettings);
  const [adding, setAdding] = useState(false);
  const [custom, setCustom] = useState("");

  const extras = meeting.attendees.filter((a) => !(BASE_ATTENDEES as readonly string[]).includes(a));
  const options = [...BASE_ATTENDEES, ...extras];
  const toggle = (id: string) =>
    update(student.id, {
      attendees: meeting.attendees.includes(id) ? meeting.attendees.filter((a) => a !== id) : [...meeting.attendees, id],
    });
  const addCustom = () => {
    const name = custom.trim();
    if (name && !meeting.attendees.includes(name)) update(student.id, { attendees: [...meeting.attendees, name] });
    setCustom("");
    setAdding(false);
  };

  return (
    <Card className="p-[18px]">
      <h2 className="text-base font-semibold leading-[22px] text-ink">회의 설정</h2>
      <div className="mt-3.5 space-y-3">
        <div>
          <label htmlFor="meeting-when" className="mb-1 block text-[13px] text-ink-2">
            일시
          </label>
          <input id="meeting-when" className={inputClass} value={meeting.when} onChange={(e) => update(student.id, { when: e.target.value })} />
        </div>
        <div>
          <label htmlFor="meeting-place" className="mb-1 block text-[13px] text-ink-2">
            장소
          </label>
          <input id="meeting-place" className={inputClass} value={meeting.place} onChange={(e) => update(student.id, { place: e.target.value })} />
        </div>
        <fieldset>
          <legend className="mb-1.5 text-[13px] text-ink-2">참석자</legend>
          <div className="flex flex-wrap gap-2">
            {options.map((id) => {
              const on = meeting.attendees.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(id)}
                  className={`h-[34px] rounded-full px-3.5 text-[13px] text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                    on ? "border-2 border-brand bg-brand-soft" : "border border-line bg-surface hover:bg-canvas"
                  }`}
                >
                  {attendeeLabel(id, student, true)}
                </button>
              );
            })}
            {adding ? (
              <input
                autoFocus
                aria-label="추가할 참석자"
                placeholder="예: 학부모 대표"
                value={custom}
                maxLength={20}
                onChange={(e) => setCustom(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustom();
                  }
                  if (e.key === "Escape") setAdding(false);
                }}
                onBlur={addCustom}
                className="h-[34px] w-36 rounded-full border border-brand bg-surface px-3 text-[13px] text-ink focus-visible:outline-2 focus-visible:outline-brand"
              />
            ) : (
              <button
                type="button"
                onClick={() => setAdding(true)}
                className="inline-flex h-[34px] items-center rounded-full border border-line bg-surface px-3.5 text-[13px] text-ink hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <Plus aria-hidden className="mr-1 size-3" />
                추가
              </button>
            )}
          </div>
        </fieldset>
      </div>
    </Card>
  );
}
