"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { downloadRosterTemplate } from "@/lib/api/endpoints";
import { describeError } from "@/lib/api/errors";

const FILE_NAME = "student-roster-template.xlsx";

/** 빈 학생 명렬 양식(XLSX) 내려받기. 같은 출처 세션으로 받고, 암호화 업로드 준비 상태와는 무관하다. */
export function RosterTemplateDownload() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function download() {
    setBusy(true);
    setError(null);
    try {
      const blob = await downloadRosterTemplate();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = FILE_NAME;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      const d = describeError(e);
      setError(`${d.title} ${d.message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader title="명렬 양식" aside="이름만 적는 빈 양식" />
      <div className="space-y-3 px-[18px] pb-[18px]">
        <ul className="list-disc space-y-1 pl-5 text-[13px] leading-5 text-ink-2">
          <li>B1 칸의 학년도는 올릴 때 선택하는 학년도와 같아야 해요.</li>
          <li>학년은 1~12 목록에서 고르고, 반은 1~99, 번호는 1~999예요. 최대 2,000명까지 적어요.</li>
          <li>이 양식은 이름만 받아요. 사진이 필요하면 아래 사진 명렬표(XLSX·PDF) 올리기를 써 주세요.</li>
        </ul>
        {error ? <Notice tone="error" title="양식을 받지 못했어요">{error}</Notice> : null}
        <Button disabled={busy} onClick={() => void download()}>
          <Download aria-hidden className="mr-1.5 size-4" />
          {busy ? "받는 중…" : "빈 양식 받기"}
        </Button>
      </div>
    </Card>
  );
}
