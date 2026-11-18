"use client";

import { FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { useStaffRoster } from "@/hooks/useStaffRoster";
import { FileCard } from "./FileCard";
import { GuideCard } from "./GuideCard";

const when = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "medium", timeStyle: "short" });
};

export function RosterImport() {
  const s = useStaffRoster();
  const loading = s.status === "loading";

  return (
    <>
      <PageHeader
        title="교직원 명단"
        description="교직원 명단(XLSX)을 올려 학교의 명단을 교체해요."
      />

      {s.status === "error" && s.loadError ? (
        <div className="space-y-3">
          <Notice tone="error" title={s.loadError.title}>{s.loadError.message}</Notice>
          <Button onClick={s.reload}>다시 시도</Button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard label="등록된 인원" value={loading || !s.roster ? "-" : `${s.roster.row_count.toLocaleString("ko-KR")}명`} />
          <StatCard label="올린 시각" value={loading || !s.roster ? "-" : when(s.roster.uploaded_at)} tone="brand" />
          <StatCard label="명단 버전" value={loading || !s.roster ? "-" : s.roster.revision.slice(0, 12)} tone="ink" />
        </div>
      )}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card className="p-[18px]">
            <form
              noValidate
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                void s.upload();
              }}
            >
              <FileCard
                icon={FileSpreadsheet}
                title="교직원 명단 (XLSX)"
                description="학교·이름·휴대폰 열이 있는 한 시트짜리 파일"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                file={s.file}
                error={s.fileError}
                disabled={s.uploading}
                onChange={s.choose}
              />
              <div className="flex items-center gap-2">
                <Button type="submit" variant="primary" disabled={!s.file || !!s.fileError || s.uploading}>
                  {s.uploading ? "올리는 중…" : "명단 교체"}
                </Button>
                <p className="ml-auto text-xs text-muted">올리면 기존 명단이 통째로 바뀌어요.</p>
              </div>
            </form>
          </Card>

          {s.uploadError ? <Notice tone="error" title={s.uploadError.title}>{s.uploadError.message}</Notice> : null}
          {s.uploaded ? (
            <Notice tone="success" title="명단을 교체했어요">
              {s.uploaded.row_count.toLocaleString("ko-KR")}명이 등록됐어요.
            </Notice>
          ) : null}
        </div>
        <GuideCard />
      </div>
    </>
  );
}
