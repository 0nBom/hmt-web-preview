"use client";

import { useState } from "react";
import { ImageOff, RotateCw, UserRound } from "lucide-react";

const SIZE = { sm: "size-9", md: "size-14", lg: "size-20" } as const;

/** 학생 사진. 사진이 없거나 불러오지 못하면 자리 표시 아이콘을 보인다. 같은 사이트의 /api 경로라 로그인 쿠키로 받는다. */
export function StudentPhoto({
  studentId,
  photoId,
  name,
  size = "md",
  shape = "round",
}: {
  studentId: string;
  photoId: string | null | undefined;
  name: string;
  size?: keyof typeof SIZE;
  /** card는 부모 폭을 채우는 84:111 사진 카드(관찰 기록 학생 찾기용) */
  shape?: "round" | "card";
}) {
  // 실패한 사진 ID를 기억해서, 다른 사진으로 바뀌면 다시 불러온다.
  const [failedId, setFailedId] = useState<string | null>(null);
  // 사진 자체가 없는 것(photoId 없음)과 있는데 못 불러온 것(failed)을 구분하고, 후자는 다시 불러올 수 있게 한다.
  const [attempt, setAttempt] = useState(0);
  const failed = photoId != null && failedId === photoId;
  const box = shape === "card" ? "block aspect-[84/111] w-full overflow-hidden rounded-lg bg-app-photo" : `${SIZE[size]} shrink-0 overflow-hidden rounded-full bg-chip`;
  if (failed) {
    return (
      <button type="button" aria-label={`${name} 사진을 불러오지 못했어요. 다시 불러오기`} title="사진을 불러오지 못했어요. 눌러서 다시 시도" onClick={(e) => { e.stopPropagation(); setFailedId(null); setAttempt((n) => n + 1); }} className={`${box} flex flex-col items-center justify-center gap-0.5 text-danger`}>
        <ImageOff aria-hidden className="size-1/3" /><RotateCw aria-hidden className="size-1/5" />
      </button>
    );
  }
  if (!photoId) {
    return (
      <span role="img" aria-label={`${name} 사진 없음`} title="등록된 사진이 없어요" className={`${box} flex items-center justify-center text-muted`}>
        <UserRound aria-hidden className="size-1/2" />
      </span>
    );
  }
  return (
    // 인증이 필요한 이미지라 next/image 최적화를 거치지 않고 그대로 받는다.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/api/students/${encodeURIComponent(studentId)}/photos/${encodeURIComponent(photoId)}${attempt ? `?retry=${attempt}` : ""}`}
      alt={`${name} 사진`}
      loading="lazy"
      onError={() => setFailedId(photoId)}
      className={`${box} object-cover`}
    />
  );
}
