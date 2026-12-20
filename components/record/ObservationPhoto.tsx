"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { getForFile } from "@/lib/api/http";
import { ApiError } from "@/lib/api/http";

type State = { kind: "idle" } | { kind: "loading" } | { kind: "ok"; url: string } | { kind: "error"; message: string };

/** 사진을 못 불러온 이유를 구분해 알려 준다(학교망 밖 / 열람 권한 없음 / 일시적 실패). */
function reason(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.code === "CAMPUS_NETWORK_REQUIRED") return "학교망에서만 볼 수 있어요. 학교 네트워크에 연결한 뒤 다시 눌러 주세요.";
    if (e.status === 403) return "이 사진을 볼 권한이 없어요.";
    if (e.status === 404) return "사진을 찾을 수 없어요.";
  }
  return "사진을 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.";
}

/** 관찰 기록에 붙은 사진 한 장. 누를 때 받아 오고(권한·학교망 오류를 구분), 받은 주소는 화면을 벗어나면 정리한다. */
export function ObservationPhoto({ recordId, photoId }: { recordId: string; photoId: string }) {
  const [state, setState] = useState<State>({ kind: "idle" });
  useEffect(() => () => { if (state.kind === "ok") URL.revokeObjectURL(state.url); }, [state]);
  const load = async () => {
    setState({ kind: "loading" });
    try {
      const blob = await getForFile(`/api/observations/${encodeURIComponent(recordId)}/photos/${encodeURIComponent(photoId)}`);
      setState({ kind: "ok", url: URL.createObjectURL(blob) });
    } catch (e) {
      setState({ kind: "error", message: reason(e) });
    }
  };
  if (state.kind === "ok") {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={state.url} alt="관찰 기록에 붙인 사진" className="max-h-64 rounded-lg border border-line object-contain" />;
  }
  return (
    <div className="space-y-1">
      <Button size="sm" disabled={state.kind === "loading"} onClick={() => void load()}>{state.kind === "loading" ? "사진 불러오는 중…" : state.kind === "error" ? "다시 시도" : "사진 보기"}</Button>
      {state.kind === "error" ? <p role="alert" className="text-xs text-danger">{state.message}</p> : null}
    </div>
  );
}
