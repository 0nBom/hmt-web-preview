"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PanelLeftClose, ShieldCheck, ChartColumn, History, Inbox, PenLine, GraduationCap, KeyRound, Smartphone, MessageSquare, Palette, School, SlidersHorizontal, UserCog, UserRound, Users, type LucideIcon } from "lucide-react";
import { loadAccess, resetAccess, type Access } from "@/lib/api/access";
import { getMe } from "@/lib/api/endpoints";
import { SCHOOL_ROLE_LABEL } from "@/lib/api/labels";
import { SchoolEmblem } from "@/components/ui/SchoolEmblem";
import { loadMySchool, type MySchool } from "@/lib/api/mySchool";
import { SIDEBAR_DEFAULT, SIDEBAR_MAX, SIDEBAR_MIN } from "@/lib/ui/sidebarWidth";
import { LogoutButton } from "./LogoutButton";

type Item = { label: string; icon: LucideIcon; href: string; show?: (a: Access) => boolean; verifiedOnly?: boolean };
type Group = { key: "staff" | "schoolAdmin" | "educationAdmin"; title: string; visible: (a: Access) => boolean; items: Item[] };

const canWrite = (a: Access) => a.canWriteObservations;
const canSeeStudents = (a: Access) => a.recordScope !== "NONE";

/** 권한별 메뉴 묶음. 계정이 가진 권한의 묶음만 보이고, 확인하지 못했거나 어느 권한도 없으면 기기 등록 전에만 모두 보인다. */
const GROUPS: Group[] = [
  {
    key: "schoolAdmin",
    title: "학교 관리자",
    visible: (a) => a.schoolAdmin,
    items: [
      { label: "관찰 기록하기", icon: PenLine, href: "/record", show: canWrite },
      { label: "내 기록 히스토리", icon: History, href: "/record/history", show: canWrite },
      { label: "학생 명단", icon: Users, href: "/students", show: canSeeStudents },
      { label: "관찰 통계", icon: ChartColumn, href: "/school/stats" },
      { label: "사례회의", icon: MessageSquare, href: "/school/meetings" },
      { label: "회의 설정", icon: SlidersHorizontal, href: "/school/meeting-settings" },
      { label: "학년별 체육복 색", icon: Palette, href: "/school/grade-settings" },
      { label: "학생 명단 올리기", icon: GraduationCap, href: "/school/student-roster" },
      { label: "교직원 계정", icon: UserCog, href: "/school/staff" },
      { label: "직무별 권한", icon: ShieldCheck, href: "/school/role-permissions" },
      // 학교 관리자도 QR을 발급할 수 있다(등록은 선택 사항). 교육청 관리자에게는 보이지 않는다.
      { label: "앱 연결", icon: Smartphone, href: "/app-connect" },
    ],
  },
  {
    key: "staff",
    title: "교직원",
    visible: (a) => a.role !== null && !a.schoolAdmin,
    items: [
      { label: "관찰 기록하기", icon: PenLine, href: "/record", show: canWrite },
      { label: "내 기록 히스토리", icon: History, href: "/record/history", show: canWrite },
      { label: "학생 명단", icon: Users, href: "/students", show: canSeeStudents },
      { label: "앱 연결", icon: Smartphone, href: "/app-connect" },
    ],
  },
  {
    key: "educationAdmin",
    title: "교육청 담당",
    visible: (a) => a.educationAdmin,
    items: [
      { label: "연계 의뢰함", icon: Inbox, href: "/platform/referrals", verifiedOnly: true },
      { label: "관찰 통계", icon: ChartColumn, href: "/platform/stats" },
      { label: "학교 추가", icon: School, href: "/platform/schools" },
      { label: "학교 관리자 계정", icon: KeyRound, href: "/platform/admin-accounts" },
    ],
  },
];

/** `open`/`onNavigate`는 좁은 화면(lg 미만)에서 서랍으로 열고 닫을 때 쓰고, `collapsed`/`onCollapse`는 넓은 화면에서 접을 때 쓴다. */
export function Sidebar({ open = false, collapsed = false, width = SIDEBAR_DEFAULT, onResize, onResizeEnd, onResizeReset, onCollapse, onNavigate }: {
  open?: boolean;
  collapsed?: boolean;
  width?: number;
  /** 넓은 화면에서 오른쪽 가장자리를 끌거나 방향키로 너비를 바꿀 때 */
  onResize?: (width: number) => void;
  onResizeEnd?: () => void;
  onResizeReset?: () => void;
  onCollapse?: () => void;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  // 확인 전에는 null이라 메뉴 영역을 비워 두고, 확인이 끝나면 채운다.
  const [access, setAccess] = useState<Access | null>(null);

  const [tries, setTries] = useState(0);
  const [school, setSchool] = useState<MySchool | null>(null);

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

  // 내 정보 메뉴 이름: "계정이름 [역할]". 이름이 없으면 아이디, 불러오지 못하면 "내 정보".
  const [accountName, setAccountName] = useState<string | null>(null);
  useEffect(() => {
    if (!access || access.unknown) return;
    const controller = new AbortController();
    getMe(controller.signal).then((me) => {
      if (!controller.signal.aborted) setAccountName(me.name || me.login_id);
    }).catch(() => {});
    return () => controller.abort();
  }, [access]);
  const roleLabel = access?.educationAdmin ? "교육청 담당" : access?.role ? SCHOOL_ROLE_LABEL[access.role] : null;
  const accountLabel = accountName ? `${accountName}${roleLabel ? ` [${roleLabel}]` : ""}` : "내 정보";

  // 학교 계정이면 교표(와 학교 관리자는 학교 이름)를 보여 준다. 교육청 담당은 학교가 없어서 건너뛴다.
  const hasSchool = access !== null && access.role !== null;
  const isSchoolAdmin = access?.schoolAdmin === true;
  useEffect(() => {
    if (!hasSchool) return;
    let alive = true;
    loadMySchool(isSchoolAdmin).then((r) => alive && setSchool(r));
    return () => {
      alive = false;
    };
  }, [hasSchool, isSchoolAdmin]);

  // 확인된 권한의 메뉴만 보인다. 기기 등록 전(권한을 알 수 없음)에만 모든 메뉴를 보여 준다.
  const matched = access ? GROUPS.filter((g) => g.visible(access)) : [];
  const shown = access && matched.length === 0 && access.deviceRequired ? GROUPS : matched;
  // 묶음 안에서도 권한이 없는 메뉴는 숨긴다(기기 등록 전에는 모두 보인다).
  const groups = shown
    .map((g) => ({ ...g, items: g.items.filter((i) => matched.length === 0 ? !i.verifiedOnly : !i.show || (access && i.show(access))) }))
    .filter((g) => g.items.length > 0);
  const failed = access?.unknown === true && !access.deviceRequired;
  const showTitles = groups.length > 1;

  return (
    <aside id="app-sidebar" className={`fixed inset-y-0 left-0 z-40 flex h-dvh w-[221px] lg:w-(--sidebar-w) shrink-0 flex-col border-r border-line bg-surface px-3.5 pb-4 pt-[22px] transition-transform print:hidden lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${collapsed ? "lg:hidden" : ""} ${open ? "translate-x-0 shadow-xl" : "invisible -translate-x-full lg:visible"}`}>
      {onResize ? (
        <ResizeHandle width={width} onResize={onResize} onResizeEnd={onResizeEnd} onReset={onResizeReset} />
      ) : null}
      <div className="relative px-[6px]">
        {onCollapse ? (
          <button
            type="button"
            aria-label="사이드바 접기"
            onClick={onCollapse}
            className="absolute -right-1 -top-2 hidden size-8 items-center justify-center rounded-[8px] text-muted hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand lg:flex"
          >
            <PanelLeftClose aria-hidden className="size-[18px]" />
          </button>
        ) : null}
        <Image src="/brand/logo.png" alt="학생맞춤통합지원" width={168} height={40} priority />
        <Image
          src="/brand/office-of-education.png"
          alt="부산광역시교육청"
          width={72}
          height={10}
          className="ml-auto mt-1"
        />
      </div>

      {hasSchool && school ? (
        <div className="mx-[6px] mt-3 flex items-center gap-2.5 rounded-[10px] bg-canvas px-2.5 py-2">
          <SchoolEmblem schoolId={school.school_id} size={32} />
          <span className="min-w-0 truncate text-[13px] font-semibold text-ink">{school.name ?? "우리 학교"}</span>
        </div>
      ) : null}

      <nav aria-label="주 메뉴" className="mt-[14px] flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto">
        {access === null ? (
          <p role="status" className="px-3 text-xs text-muted">메뉴를 불러오는 중…</p>
        ) : null}
        {failed ? (
          <div role="alert" className="space-y-1.5 px-3 text-xs text-muted">
            <p>{matched.length > 0 ? "일부 메뉴를 확인하지 못했어요." : "메뉴를 확인하지 못했어요."}</p>
            <p>{access?.failure === "server" ? "서버가 잠시 응답하지 않아요." : "인터넷 연결을 확인해 주세요."}</p>
            {tries < 2 ? (
              <p>자동으로 다시 확인하고 있어요…</p>
            ) : (
              <button type="button" onClick={() => { resetAccess(); setTries(0); }} className="font-semibold text-brand underline-offset-2 hover:underline">다시 확인</button>
            )}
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
                  onClick={onNavigate}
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

      <div className="mt-3 flex flex-col gap-1 print:hidden">
        <Link
          href="/account"
          aria-current={pathname === "/account" ? "page" : undefined}
          aria-label={accountName ? `내 정보: ${accountLabel}` : undefined}
          onClick={onNavigate}
          className={`flex h-11 items-center gap-2.5 rounded-[10px] px-3 text-sm leading-5 ${
            pathname === "/account" ? "bg-brand-soft font-semibold text-brand-dark" : "text-ink hover:bg-canvas"
          }`}
        >
          <UserRound aria-hidden className="size-[18px] shrink-0" />
          <span className="min-w-0 truncate" title={accountLabel}>{accountLabel}</span>
        </Link>
        <LogoutButton />
      </div>
    </aside>
  );
}

/** 사이드바 오른쪽 가장자리의 너비 조절 손잡이. 끌거나 방향키(←→, Shift는 크게, Home/End는 최소·최대)로 조절하고, 두 번 누르면 기본 너비로 돌아간다. */
function ResizeHandle({ width, onResize, onResizeEnd, onReset }: { width: number; onResize: (w: number) => void; onResizeEnd?: () => void; onReset?: () => void }) {
  // 이벤트 처리는 ref로 판단하고(빠르게 이어지는 이벤트에도 어긋나지 않게), 모양만 state로 바꾼다.
  const active = useRef(false);
  const [dragging, setDragging] = useState(false);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    active.current = true;
    setDragging(true);
    // 끄는 동안 글자가 선택되거나 커서가 바뀌지 않게 한다.
    document.body.style.userSelect = "none";
    document.body.style.cursor = "col-resize";
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!active.current) return;
    // 사이드바는 화면 왼쪽 끝에 붙어 있어서 포인터 x가 곧 너비다.
    onResize(e.clientX);
  };
  const stop = () => {
    if (!active.current) return;
    active.current = false;
    setDragging(false);
    document.body.style.userSelect = "";
    document.body.style.cursor = "";
    onResizeEnd?.();
  };
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 48 : 16;
    const next = e.key === "ArrowLeft" ? width - step : e.key === "ArrowRight" ? width + step : e.key === "Home" ? SIDEBAR_MIN : e.key === "End" ? SIDEBAR_MAX : null;
    if (next === null) return;
    e.preventDefault();
    onResize(next);
    onResizeEnd?.();
  };

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="사이드바 너비 조절"
      aria-valuemin={SIDEBAR_MIN}
      aria-valuemax={SIDEBAR_MAX}
      aria-valuenow={width}
      tabIndex={0}
      title="끌어서 너비 조절 · 두 번 누르면 원래대로"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={stop}
      onPointerCancel={stop}
      onDoubleClick={onReset}
      onKeyDown={onKeyDown}
      className={`group absolute inset-y-0 -right-[3px] z-10 hidden w-[7px] cursor-col-resize touch-none justify-center focus-visible:outline-none lg:flex`}
    >
      <span aria-hidden className={`h-full w-[3px] rounded-full transition-colors group-hover:bg-brand/40 group-focus-visible:bg-brand ${dragging ? "bg-brand" : ""}`} />
    </div>
  );
}
