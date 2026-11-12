import Image from "next/image";
import {
  House,
  ImageUp,
  Shirt,
  SlidersHorizontal,
  Smartphone,
  TriangleAlert,
  UserCheck,
  type LucideIcon,
} from "lucide-react";

const ITEMS: { label: string; icon: LucideIcon; active?: boolean }[] = [
  { label: "명단·사진", icon: ImageUp, active: true },
  { label: "교직원 승인", icon: UserCheck },
  { label: "등록 기기", icon: Smartphone },
  { label: "학교망 IP", icon: House },
  { label: "위기 알림 담당", icon: TriangleAlert },
  { label: "감지 기준", icon: SlidersHorizontal },
  { label: "학년 색", icon: Shirt },
];

/** Figma 10번(학교 관리자) 사이드바. 이 앱은 명렬표 화면만 있어서 나머지 메뉴는 비활성이다. */
export function Sidebar() {
  return (
    <aside className="sticky top-0 flex h-screen w-[221px] shrink-0 flex-col border-r border-line bg-surface px-3.5 pb-4 pt-[22px]">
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
      <nav aria-label="주 메뉴" className="mt-[18px] flex flex-col gap-1">
        {ITEMS.map(({ label, icon: Icon, active }) => (
          <span
            key={label}
            aria-current={active ? "page" : undefined}
            aria-disabled={active ? undefined : true}
            className={`flex h-11 items-center gap-2.5 rounded-[10px] px-3 text-sm leading-5 ${
              active ? "bg-brand-soft font-semibold text-brand-dark" : "text-ink"
            }`}
          >
            <Icon aria-hidden className="size-[18px] shrink-0" />
            {label}
          </span>
        ))}
      </nav>
      <p className="mt-auto rounded-[10px] bg-canvas px-3 py-3.5 text-xs leading-[19px] text-muted">
        학교 관리자는 사례 상세를 볼 수 없어요. 교직원별 입력 건수는 어떤 화면에도 표시되지 않아요.
      </p>
    </aside>
  );
}
