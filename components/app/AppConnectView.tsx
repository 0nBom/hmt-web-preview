"use client";

import { QRCodeSVG } from "qrcode.react";
import { Smartphone } from "lucide-react";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { toast } from "@/lib/ui/toast";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { useAppHandoff } from "@/hooks/useAppHandoff";
import { ToastOnChange } from "@/components/ui/ToastOnChange";

/** 앱 열기용 HTTPS 링크 도메인(환경별). 없으면 현재 주소로 만들어 테스트만 할 수 있다. */
const CONFIGURED_ORIGIN = process.env.NEXT_PUBLIC_APP_LINK_ORIGIN?.replace(/\/$/, "");

/** `https://<링크 도메인>/app/connect#code=<코드>`. 코드는 fragment라 서버로 전송되지 않는다. */
function connectUrl(code: string): string {
  const url = new URL("/app/connect", CONFIGURED_ORIGIN ?? window.location.origin);
  url.hash = new URLSearchParams({ code }).toString();
  return url.href;
}

const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export function AppConnectView() {
  const h = useAppHandoff();
  const busy = h.status === "issuing" || h.resetting;
  const { confirm, dialog } = useConfirm();
  const device = h.deviceQuery.data?.device;
  const reset = async () => {
    if (!device) return;
    const ok = await confirm({
      title: "내 앱 기기를 초기화할까요?",
      message: "이전 휴대폰에서 로그아웃되고 발급한 QR은 만료돼요. 현재 웹 로그인과 패스키는 유지돼요. 새 휴대폰은 새 QR로 연결할 수 있어요.",
      confirmLabel: "기기 초기화",
      tone: "danger",
    });
    if (ok && await h.reset(device.id)) {
      toast.success("내 앱 기기를 초기화했어요", "새 QR을 만들어 휴대폰을 연결해 주세요.");
    }
  };

  return (
    <>
      {dialog}
      <PageHeader title="앱 연결" description="휴대폰으로 QR을 한 번 스캔하면 기기 등록과 앱 로그인이 함께 끝나요." />

      <Notice title="이렇게 연결해요">
        {"1. 아래에서 QR을 만들어요.\n2. 휴대폰 앱의 스캐너(또는 카메라)로 QR을 읽어요.\n3. 휴대폰에서 아이디·비밀번호·패스키를 다시 입력하지 않아도 돼요. 처음 연결하는 휴대폰이면 그 휴대폰이 기기로 등록돼요."}
      </Notice>

      {!CONFIGURED_ORIGIN ? (
        <Notice tone="warn" title="앱 링크 도메인이 설정되지 않았어요">
          NEXT_PUBLIC_APP_LINK_ORIGIN이 없어 현재 주소로 QR을 만들어요. 앱 안의 스캐너로 테스트할 때만 쓸 수 있고, 카메라로 앱이 바로 열리지는 않아요.
        </Notice>
      ) : null}

      <Card className="mx-auto w-full max-w-[420px] p-6">
        {h.status === "active" && h.code ? (
          <div className="flex flex-col items-center gap-4">
            <div className="rounded-xl border border-line bg-white p-2">
              <QRCodeSVG value={connectUrl(h.code)} size={240} marginSize={4} level="M" title="교직원 앱 로그인" />
            </div>
            <p role="timer" aria-live="off" className="text-sm font-semibold text-ink">
              남은 시간 {formatTime(h.remaining)}
            </p>
            <p className="text-center text-xs leading-[19px] text-muted">
              이 QR은 한 번만 쓸 수 있어요. 다른 사람에게 보여 주거나 화면을 캡처해 공유하지 마세요. 다시 만들면 이전 QR은 바로 쓸 수 없게 돼요.
            </p>
            <Button variant="outline" onClick={h.issue} disabled={busy}>다시 발급</Button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 py-4 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-brand-soft text-brand-dark">
              <Smartphone aria-hidden className="size-6" />
            </span>
            {h.status === "expired" ? (
              <p role="status" className="text-sm text-muted">QR이 만료됐어요. 필요하면 새로 만들어 주세요.</p>
            ) : (
              <p className="text-sm text-muted">QR은 만든 뒤 2분 동안, 한 번만 쓸 수 있어요.</p>
            )}
            {h.needsReauth ? (
              <>
                <Notice tone="warn" title="패스키로 다시 확인해 주세요">
                  QR을 만들려면 최근 2분 안에 패스키로 본인 확인을 해야 해요.
                </Notice>
                <Button variant="primary" onClick={h.reauthenticate} disabled={busy}>패스키로 확인하고 QR 만들기</Button>
              </>
            ) : (
              <Button variant="primary" onClick={h.issue} disabled={busy}>
                {h.status === "issuing" ? "만드는 중…" : h.status === "expired" ? "새 QR 만들기" : "앱 연결 QR 만들기"}
              </Button>
            )}
          </div>
        )}
      </Card>

      <ToastOnChange tone="error" value={h.error} />

      <Card className="mx-auto w-full max-w-[420px] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-ink">내 앱 기기</h2>
          {h.deviceQuery.isError ? (
            <Button size="sm" onClick={() => void h.deviceQuery.refetch()} disabled={h.deviceQuery.isFetching}>다시 조회</Button>
          ) : device ? (
            <Button size="sm" className="!border-danger !text-danger" disabled={busy} onClick={() => void reset()}>
              {h.resetting ? "초기화 중…" : "기기 초기화"}
            </Button>
          ) : null}
        </div>
        <p className="mt-2 text-sm leading-5 text-muted" role="status">
          {h.deviceQuery.isPending ? "등록 기기를 확인하고 있어요." : h.deviceQuery.isError ? "기기 정보를 불러오지 못했어요." : device
            ? `${device.platform === "IOS" ? "iOS" : "Android"} 기기가 등록돼 있어요. 휴대폰을 바꿨다면 기기를 초기화하고 새 QR로 연결해 주세요.`
            : "등록된 휴대폰이 없어요. 위에서 QR을 만들어 연결해 주세요."}
        </p>
      </Card>
    </>
  );
}
