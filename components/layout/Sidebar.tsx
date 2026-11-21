import Image from "next/image";
import Link from "next/link";
import {
  Activity,
  ChartColumn,
  Briefcase,
  MessageSquare,
  Globe,
  House,
  ImageUp,
  KeyRound,
  School,
  ShieldCheck,
  Shirt,
  SlidersHorizontal,
  Smartphone,
  TriangleAlert,
  UserCog,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { LogoutButton } from "./LogoutButton";

export type SidebarVariant = "schoolAdmin" | "platformAdmin" | "caseManager";

type Item = { label: string; icon: LucideIcon; href?: string; active?: boolean };
type Nav = { badge?: string; badgeClass?: string; items: Item[]; footer: string };

/** Figma의 역할별 사이드바. 이 앱에 화면이 있는 메뉴만 active이고 나머지는 비활성이다. */
const NAV: Record<SidebarVariant, (active: string) => Nav> = {
  schoolAdmin: (active) => ({
    items: [
      { label: "관찰 통계", icon: ChartColumn, href: "/school/stats" },
      { label: "사례회의", icon: MessageSquare, href: "/school/meetings" },
      { label: "교직원 명단", icon: ImageUp, href: "/roster" },
      { label: "교직원 계정", icon: UserCog, href: "/school/staff" },
      { label: "역할·권한", icon: ShieldCheck, href: "/school/roles" },
      { label: "등록 기기", icon: Smartphone },
      { label: "학교망 IP", icon: House },
      { label: "위기 알림 담당", icon: TriangleAlert },
      { label: "학년 색", icon: Shirt },
    ].map((i) => ({ ...i, active: i.label === active })),
    footer:
      "학교 관리자는 사례 상세를 볼 수 없어요. 교직원별 입력 건수는 어떤 화면에도 표시되지 않아요.",
  }),
  caseManager: (active) => ({
    badge: "관리자",
    badgeClass: "bg-lime-badge text-lime-badge-ink",
    items: [
      { label: "감지 통계", icon: ChartColumn, href: "/support/detections" },
      { label: "사례회의", icon: MessageSquare, href: "/support/meetings" },
      { label: "전교생 기록", icon: Briefcase },
      { label: "설정", icon: SlidersHorizontal },
    ].map((i) => ({ ...i, active: i.label === active })),
    footer: "사례 열람과 회의자료 출력은 모두 기록돼요.",
  }),
  platformAdmin: (active) => ({
    badge: "플랫폼 관리자",
    items: [
      { label: "참여 학교", icon: School },
      { label: "학교 관리자 계정", icon: KeyRound, href: "/platform/admin-accounts" },
      { label: "기술지원 접근", icon: Wrench },
      { label: "시스템 상태", icon: Activity },
      { label: "전국 익명 통계", icon: Globe },
    ].map((i) => ({ ...i, active: i.label === active })),
    footer: "시스템 설정과 장애 대응을 맡아요. 학생 정보 열람 권한은 없어요.",
  }),
};

export function Sidebar({
  variant = "schoolAdmin",
  active = "명단·사진",
}: {
  variant?: SidebarVariant;
  /** 현재 화면의 메뉴 이름 */
  active?: string;
}) {
  const nav = NAV[variant](active);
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
      {nav.badge ? (
        <p
          className={`mt-3 inline-flex h-[22px] w-fit items-center rounded-full px-2.5 text-[11px] font-bold ${nav.badgeClass ?? "bg-dark text-white"}`}
        >
          {nav.badge}
        </p>
      ) : null}
      <nav aria-label="주 메뉴" className="mt-[18px] flex flex-col gap-1">
        {nav.items.map(({ label, icon: Icon, href, active: isActive }) => {
          const className = `flex h-11 items-center gap-2.5 rounded-[10px] px-3 text-sm leading-5 ${
            isActive ? "bg-brand-soft font-semibold text-brand-dark" : "text-ink"
          }`;
          const content = (
            <>
              <Icon aria-hidden className="size-[18px] shrink-0" />
              {label}
            </>
          );
          // 이 앱에 화면이 있는 메뉴만 링크이고, 나머지는 비활성이다.
          return href ? (
            <Link
              key={label}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={`${className} ${isActive ? "" : "hover:bg-canvas"}`}
            >
              {content}
            </Link>
          ) : (
            <span key={label} aria-disabled="true" className={className}>
              {content}
            </span>
          );
        })}
      </nav>
      <div className="mt-auto print:hidden">
        <LogoutButton />
      </div>
      <p className="mt-2 rounded-[10px] bg-canvas px-3 py-3.5 text-xs leading-[19px] text-muted">
        {nav.footer}
      </p>
    </aside>
  );
}
