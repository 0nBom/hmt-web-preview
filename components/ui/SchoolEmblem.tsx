"use client";

import { School as SchoolIcon } from "lucide-react";
import { useState } from "react";

/** 교표가 없다고(404) 확인된 학교. 같은 학교를 다시 요청하지 않는다. */
const missing = new Set<string>();

/**
 * 학교 교표(GET /api/schools/{school_id}/logo). 교표가 없거나 불러오지 못하면 기본 학교 아이콘을 보여 준다.
 * 응답에 sandbox CSP가 붙어 있어서 SVG도 `<img>`로만 쓴다.
 */
export function SchoolEmblem({ schoolId, size = 32, className = "" }: { schoolId: string | null | undefined; size?: number; className?: string }) {
  const [failed, setFailed] = useState(false);
  const box = { width: size, height: size };
  if (!schoolId || failed || missing.has(schoolId)) {
    return (
      <span aria-hidden style={box} className={`inline-flex shrink-0 items-center justify-center rounded-[8px] bg-canvas text-muted ${className}`}>
        <SchoolIcon style={{ width: size * 0.6, height: size * 0.6 }} />
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- 인증이 필요한 API 이미지라 next/image 최적화를 거치지 않는다.
    <img
      src={`/api/schools/${encodeURIComponent(schoolId)}/logo`}
      alt=""
      aria-hidden
      width={size}
      height={size}
      loading="lazy"
      onError={() => {
        missing.add(schoolId);
        setFailed(true);
      }}
      className={`shrink-0 rounded-[8px] object-contain ${className}`}
    />
  );
}
