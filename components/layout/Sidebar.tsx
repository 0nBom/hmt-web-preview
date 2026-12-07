"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChartColumn, PenLine, GraduationCap, KeyRound, Smartphone, MessageSquare, ShieldCheck, SlidersHorizontal, UserCog, Users, type LucideIcon } from "lucide-react";
import { loadAccess, resetAccess, type Access } from "@/lib/api/access";
import { LogoutButton } from "./LogoutButton";

type Item = { label: string; icon: LucideIcon; href: string };
type Group = { key: keyof Omit<Access, "unknown">; title: string; footer: string; items: Item[] };

/** 권한별 메뉴 묶음. 계정이 가진 권한의 묶음만 보이고, 확인하지 못했거나 어느 권한도 없으면 모두 보인다. */
const GROUPS: Group[] = [
  {
    key: "schoolAdmin",
    title: "학교 관리자",
    footer: "학교 관리자는 사례 상세를 볼 수 없어요. 교직원별 입력 건수는 어떤 화면에도 표시되지 않아요.",
    items: [
      { label: "관찰 기록하기", icon: PenLine, href: "/record" },
      { label: "관찰 통계", icon: ChartColumn, href: "/school/stats" },
      { label: "사례회의", icon: MessageSquare, href: "/school/meetings" },
      { label: "회의 설정", icon: SlidersHorizontal, href: "/school/meeting-settings" },
      { label: "학생 명단", icon: GraduationCap, href: "/school/student-roster" },
      { label: "교직원 계정", icon: UserCog, href: "/school/staff" },
      { label: "역할·권한", icon: ShieldCheck, href: "/school/roles" },
    ],
  },
  {
    key: "teacher",
    title: "교사",
    footer: "사례 열람과 회의자료 출력은 모두 기록돼요.",
    items: [
      { label: "관찰 기록하기", icon: PenLine, href: "/record" },
      { label: "학생 명단", icon: Users, href: "/students" },
      { label: "감지 통계", icon: ChartColumn, href: "/support/detections" },
      { label: "사례회의", icon: MessageSquare, href: "/support/meetings" },
      { label: "앱 연결", icon: Smartphone, href: "/app-connect" },
    ],
  },
  {
    key: "educationAdmin",
    title: "교육청 담당",
    footer: "교육청 담당은 학생 정보를 볼 수 없어요. 관할 학교의 학교 관리자 계정만 관리해요.",
    items: [
      { label: "관찰 통계", icon: ChartColumn, href: "/platform/stats" },
      { label: "학교 관리자 계정", icon: KeyRound, href: "/platform/admin-accounts" },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  // 확인 전에는 null이라 메뉴 영역을 비워 두고, 확인이 끝나면 채운다.
  const [access, setAccess] = useState<Access | null>(null);

  const [tries, setTries] = useState(0);

  useEffect(() => {
    let alive = true;
    loadAccess().then((a) => {
      if (!alive) return;
      setAccess(a);
      // 확인에 실패했으면 잠시 뒤 두 번까지 자동으로 다시 확인한다.
      if (a.unknown && tries < 2) setTimeout(() => alive && setTries((n) => n + 1), 3000);
    });
    return () => {
      alive = false;
    };
  }, [tries]);

  // 확인된 권한의 메뉴만 보인다. 기기 등록 전(권한을 알 수 없음)에만 모든 메뉴를 보여 준다.
  const matched = access ? GROUPS.filter((g) => access[g.key]) : [];
  const groups = access ? (matched.length > 0 ? matched : access.deviceRequired ? GROUPS : []) : [];
  const failed = access?.unknown === true && !access.deviceRequired;
  const showTitles = groups.length > 1;

  return (
    <aside className="sticky top-0 flex print:hidden h-screen w-[221px] shrink-0 flex-col border-r border-line bg-surface px-3.5 pb-4 pt-[22px]">
      <div className="px-[6px]">
        <Image src="/brand/logo.png" alt="학생맞춤통합지원" width={168} height={40} priority />
        <Image
          src="/brand/office-of-education.png"
          alt="부산광역시교육청"
          width={72}
          height={10}
          className="ml-auto mt-1"
        />
      </div>

      <nav aria-label="주 메뉴" className="mt-[18px] flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto">
        {access === null ? (
          <p role="status" className="px-3 text-xs text-muted">메뉴를 불러오는 중…</p>
        ) : null}
        {failed ? (
          <div role="alert" className="space-y-1.5 px-3 text-xs text-muted">
            <p>{matched.length > 0 ? "일부 메뉴를 확인하지 못했어요." : "메뉴를 확인하지 못했어요."}</p>
            <button type="button" onClick={() => { resetAccess(); setTries(0); }} className="font-semibold text-brand underline-offset-2 hover:underline">다시 확인</button>
          </div>
        ) : null}
        {groups.map((group) => (
          <div key={group.key} className="flex flex-col gap-1">
            {showTitles ? <p className="px-3 pb-0.5 text-[11px] font-bold text-muted">{group.title}</p> : null}
            {group.items.map(({ label, icon: Icon, href }) => {
              const isActive = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex h-11 items-center gap-2.5 rounded-[10px] px-3 text-sm leading-5 ${
                    isActive ? "bg-brand-soft font-semibold text-brand-dark" : "text-ink hover:bg-canvas"
                  }`}
                >
                  <Icon aria-hidden className="size-[18px] shrink-0" />
                  {label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="mt-3 print:hidden">
        <LogoutButton />
      </div>
      {groups.length > 0 ? (
        <p className="mt-2 rounded-[10px] bg-canvas px-3 py-3.5 text-xs leading-[19px] text-muted">{groups[0].footer}</p>
      ) : null}
    </aside>
  );
}
