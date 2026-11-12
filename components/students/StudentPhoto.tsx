"use client";

import { useState } from "react";
import { UserRound } from "lucide-react";

export type PhotoResult = "ok" | "none";

/**
 * 학생 사진. 목록 응답에는 사진 정보가 없어서 사진을 직접 요청해 보고, 404면 사진 없음으로 둔다.
 * 사진은 세션 쿠키로 열리는 같은 출처 경로이고 브라우저 저장소에는 넣지 않는다.
 * 사진 있는 학생 수를 세려고 lazy 로딩 없이 바로 요청한다(목록은 최대 50명).
 */
export function StudentPhoto({
  id,
  name,
  version,
  onResult,
}: {
  id: string;
  name: string;
  /** 새로고침할 때 올려서 사진을 다시 요청한다. */
  version: number;
  onResult: (id: string, result: PhotoResult) => void;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <span className="flex h-[52px] w-10 items-end justify-center overflow-hidden rounded-md bg-[#dde7e4]">
      {failed ? (
        <UserRound aria-label={`${name} 사진 없음`} role="img" className="size-8 text-[#8a9a96]" />
      ) : (
        // 인증이 필요한 같은 출처 이미지라 next/image 최적화를 쓰지 않는다.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={version}
          src={`/api/students/${id}/photo?v=${version}`}
          alt={`${name} 사진`}
          width={40}
          height={52}
          decoding="async"
          className="h-full w-full object-cover"
          onLoad={() => onResult(id, "ok")}
          onError={() => {
            setFailed(true);
            onResult(id, "none");
          }}
        />
      )}
    </span>
  );
}
