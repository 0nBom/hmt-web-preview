import { X } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { formatKst } from "@/lib/platform/format";
import type { IssuedAccount } from "@/lib/platform/types";

/** 학교 관리자·교직원 발급 결과가 함께 쓰는 최소 모양 */
export type IssuedCredentials = Pick<IssuedAccount, "login_id" | "activation_code" | "issued_at"> & {
  school: { name: string };
};
import { CopyButton } from "./CopyButton";

/** 발급 직후 한 번만 보이는 아이디와 활성화 코드. 닫으면 다시 볼 수 없다. */
export function IssuedResult({
  issued,
  subtitle,
  onClose,
}: {
  issued: IssuedCredentials;
  /** 비우면 `학교 이름 · 발급 시각` */
  subtitle?: string;
  onClose: () => void;
}) {
  return (
    <Card className="border-brand p-[18px]" role="status">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-brand-dark">발급했어요</h2>
          <p className="mt-0.5 text-xs text-muted">
            {subtitle ?? `${issued.school.name} · ${formatKst(issued.issued_at)}`}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="발급 결과 닫기"
          className="rounded-md p-1.5 text-muted hover:bg-chip focus-visible:outline-2 focus-visible:outline-brand"
        >
          <X aria-hidden className="size-4" />
        </button>
      </div>

      <dl className="mt-4 space-y-3">
        <div>
          <dt className="text-xs text-muted">아이디</dt>
          <dd className="mt-1 flex flex-wrap items-center gap-2">
            <code className="select-all rounded-md bg-canvas px-2.5 py-1.5 font-mono text-[15px] font-bold text-ink">
              {issued.login_id}
            </code>
            <CopyButton value={issued.login_id} label="아이디" />
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted">활성화 코드 (일회용)</dt>
          <dd className="mt-1 flex flex-wrap items-center gap-2">
            <code className="select-all break-all rounded-md bg-canvas px-2.5 py-1.5 font-mono text-xs text-ink">
              {issued.activation_code}
            </code>
            <CopyButton value={issued.activation_code} label="활성화 코드" />
          </dd>
        </div>
      </dl>

      <p className="mt-4 rounded-[10px] bg-warn-soft px-3.5 py-3 text-xs leading-[18px] text-warn-ink">
        활성화 코드는 지금 한 번만 보여요. 이 창을 닫으면 다시 볼 수 없으니, 안전한 방법으로 학교 담당자에게 전달해 주세요.
        담당자는 이 코드로 비밀번호를 정해 계정을 활성화해요.
      </p>
    </Card>
  );
}
