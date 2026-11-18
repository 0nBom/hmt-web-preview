import { Card } from "@/components/ui/Card";

export function GuideCard() {
  return (
    <Card className="p-[18px]">
      <h2 className="text-base font-bold text-ink">올리기 전에 확인해요</h2>
      <ul className="mt-3 space-y-2 text-[13px] leading-5 text-ink-2">
        <li>
          <b className="text-ink">XLSX</b> 한 시트에 학교·이름·휴대폰 열이 텍스트로 들어 있어야 해요.
        </li>
        <li>
          <b className="text-ink">교체</b> 올린 명단은 기존 교직원 명단을 통째로 바꿔요. 일부만 올리면 나머지가 빠져요.
        </li>
        <li>
          <b className="text-ink">한도</b> 파일 하나당 1 MiB 이하예요.
        </li>
      </ul>
      <p className="mt-3.5 rounded-[10px] bg-canvas px-3 py-2.5 text-xs leading-[18px] text-muted">
        명단은 교직원 가입 신청이 명단과 맞는지 확인하는 데 쓰여요. 이 화면은 파일과 내용을 브라우저에 저장하지 않아요.
      </p>
    </Card>
  );
}
