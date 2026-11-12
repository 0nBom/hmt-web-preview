import { Notice } from "@/components/ui/Notice";
import { StatCard } from "@/components/ui/StatCard";
import type { Preview } from "@/lib/roster/types";

/** committed: 등록을 마친 뒤에는 "등록할 수 있어요" 안내를 숨기고 결과 안내만 남긴다. */
export function PreviewSummary({ preview, committed }: { preview: Preview; committed: boolean }) {
  const withoutPhoto = preview.rows.filter((r) => !r.has_photo).length;
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="학생" value={`${preview.students}명`} />
        <StatCard label="연결된 사진" value={`${preview.photos}장`} tone="brand" />
        <StatCard label="사진 없음" value={`${withoutPhoto}명`} tone="warn" />
        <StatCard label="불일치" value={`${preview.issues.length}건`} tone={preview.issues.length ? "danger" : "ink"} />
      </div>
      {committed ? null : preview.can_commit ? (
        <Notice tone="success" title="등록할 수 있어요">
          사진이 없는 학생이 있어도 등록은 돼요. 내용을 확인한 뒤 등록을 확정해 주세요.
        </Notice>
      ) : (
        <Notice tone="error" title="불일치를 해결한 뒤 다시 미리보기 해 주세요">
          불일치가 있으면 등록할 수 없어요. 파일을 고쳐 다시 올려 주세요.
        </Notice>
      )}
    </div>
  );
}
