"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { attendeeText, meetingKind, TIER_LABEL } from "@/lib/support/meetings";
import { useSupportStore } from "@/lib/support/store";
import { STUDENTS } from "@/lib/support/students";
import { KindBadge } from "./StatusBadge";
import { useSupportPaths } from "./useSupportPaths";

type Tab = "upcoming" | "past";

/** 학교 전체 사례회의 목록. 새 회의는 감지 통계에서 학생을 골라 연다. */
export function MeetingsView() {
  const router = useRouter();
  const paths = useSupportPaths();
  const meetings = useSupportStore((s) => s.meetings);
  const start = useSupportStore((s) => s.start);
  const [tab, setTab] = useState<Tab>("upcoming");
  const [query, setQuery] = useState("");

  const rows = STUDENTS.filter((s) => {
    const m = meetings[s.id];
    const inTab = tab === "past" ? m.phase === "done" : m.requested && m.phase !== "done";
    return inTab && s.name.includes(query.trim());
  });

  return (
    <>
      <PageHeader
        title="사례회의"
        aside={
          <div className="relative w-[266px]">
            <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              aria-label="학생 이름으로 찾기"
              placeholder="학생 이름으로 찾기"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-11 w-full rounded-[10px] border border-line bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-placeholder focus-visible:outline-2 focus-visible:outline-brand"
            />
          </div>
        }
      />
      <p className="-mt-3 text-sm text-muted">
        학교 전체 회의 목록이에요. 새 회의는{" "}
        <Link href={paths.detections} className="text-brand underline-offset-2 hover:underline">
          감지 통계
        </Link>
        에서 학생을 골라 열어요.
      </p>

      <div role="tablist" aria-label="회의 구분" className="flex gap-1.5">
        {(
          [
            ["upcoming", "예정된 회의"],
            ["past", "지난 회의"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`h-10 rounded-full border px-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
              tab === id ? "border-dark bg-dark text-white" : "border-line bg-surface text-ink hover:bg-canvas"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <p role="status" className="px-4 py-12 text-center text-[13px] text-muted">
            {query ? "찾는 학생의 회의가 없어요." : tab === "past" ? "지난 회의가 아직 없어요." : "예정된 회의가 없어요."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-[13px]">
              <thead>
                <tr className="bg-th text-xs font-semibold text-muted">
                  {["일시", "학생", "회의", "참석자", tab === "past" ? "결정" : "회의자료", ""].map((h, i) => (
                    <th key={i} scope="col" className="whitespace-nowrap px-4 py-2.5 text-left">
                      {h || <span className="sr-only">동작</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => {
                  const m = meetings[s.id];
                  const decision = m.decision;
                  return (
                    <tr key={s.id} className="border-t border-line-soft">
                      <td className="whitespace-nowrap px-4 py-3">
                        <b className="block text-sm leading-5 text-ink">{m.when}</b>
                        <span className="text-xs text-muted">{m.place}</span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <b className="block text-sm leading-5 text-ink">{s.name}</b>
                        <span className="text-xs text-muted">
                          {s.grade}학년 {s.classNo}반
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <KindBadge kind={meetingKind(s)} />
                      </td>
                      <td className="px-4 py-3 text-ink-2">{attendeeText(m, s)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-2">
                        {tab === "past" ? (
                          decision?.needed && decision.tier ? (
                            <Badge tone="info">{TIER_LABEL[decision.tier]} 결정</Badge>
                          ) : (
                            <Badge tone="neutral">관찰 유지</Badge>
                          )
                        ) : (
                          "생성됨"
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <span className="inline-flex gap-1.5">
                          <Button size="sm" onClick={() => router.push(paths.material(s.id))}>
                            회의자료
                          </Button>
                          {tab === "upcoming" ? (
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => {
                                start(s.id);
                                router.push(paths.meeting(s.id));
                              }}
                            >
                              회의 시작
                            </Button>
                          ) : null}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
