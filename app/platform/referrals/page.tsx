import { PageHeader } from "@/components/ui/PageHeader";
import { InboxList } from "./InboxList";

export const metadata = { title: "연계 의뢰함 · 학생맞춤통합지원" };

export default function InboxPage() {
  return <><PageHeader title="연계 의뢰함" description="관할 학교에서 제출한 연계 의뢰서를 확인해요." /><InboxList /></>;
}
