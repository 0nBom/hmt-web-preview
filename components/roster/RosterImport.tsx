"use client";

import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { useRosterImport } from "@/hooks/useRosterImport";
import { CommitPanel } from "./CommitPanel";
import { ConnectionStatus } from "./ConnectionStatus";
import { GuideCard } from "./GuideCard";
import { IssueList } from "./IssueList";
import { PreviewSummary } from "./PreviewSummary";
import { RosterTable } from "./RosterTable";
import { UploadForm } from "./UploadForm";

export function RosterImport() {
  const s = useRosterImport();
  const busy = s.status !== "idle";

  return (
    <>
      <PageHeader
        title="명렬표 등록"
        description="학교 코드와 학년도를 정하고 PDF나 XLSX를 올린 뒤, 미리보기에서 확인하고 등록을 확정해요."
        aside={<ConnectionStatus />}
      />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-5">
          <UploadForm
            values={s.values}
            errors={s.errors}
            busy={busy}
            previewing={s.status === "previewing"}
            onField={s.setField}
            onPreview={s.runPreview}
            onReset={s.reset}
          />

          {s.error ? <Notice tone="error" title={s.error.title}>{s.error.message}</Notice> : null}

          {s.preview ? (
            <>
              <PreviewSummary preview={s.preview} committed={s.result !== null} />
              <IssueList issues={s.preview.issues} />
              <CommitPanel
                preview={s.preview}
                result={s.result}
                committing={s.status === "committing"}
                canCommit={s.canCommit}
                onCommit={s.runCommit}
              />
              <RosterTable rows={s.preview.rows} issues={s.preview.issues} />
            </>
          ) : null}
        </div>
        <GuideCard />
      </div>
    </>
  );
}
