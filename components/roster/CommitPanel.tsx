import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import type { CommitResult, Preview } from "@/lib/roster/types";

export function CommitPanel({
  preview,
  result,
  committing,
  canCommit,
  onCommit,
}: {
  preview: Preview;
  result: CommitResult | null;
  committing: boolean;
  canCommit: boolean;
  onCommit: () => void;
}) {
  if (result) {
    return (
      <Notice tone="success" title="등록을 마쳤어요">
        학생 {result.saved}명을 처리하고 사진 {result.photos_imported}장을 반영했어요. 이미 있던 학생도 처리 건수에
        포함되며, 같은 명단을 다시 등록해도 중복되지 않아요.
      </Notice>
    );
  }

  return (
    <Card className="p-[18px]">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-ink">
            학생 {preview.students}명 · 사진 {preview.photos}장
          </p>
          <p className="text-xs text-muted">
            {preview.can_commit
              ? "미리보기와 같은 파일로 등록해요. 같은 자리에 다른 이름이 이미 저장돼 있으면 전체가 취소돼요."
              : "불일치가 있어 등록할 수 없어요."}
          </p>
        </div>
        <Button variant="primary" disabled={!canCommit} onClick={onCommit}>
          {committing ? "등록하는 중…" : "등록 확정"}
        </Button>
      </div>
    </Card>
  );
}
