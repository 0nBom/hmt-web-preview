import { Card } from "@/components/ui/Card";

export function GuideCard() {
  return (
    <Card className="p-[18px]">
      <h2 className="text-base font-bold text-ink">올리기 전에 확인해요</h2>
      <ul className="mt-3 space-y-2 text-[13px] leading-5 text-ink-2">
        <li>
          <b className="text-ink">PDF</b> 텍스트형 학년·반·번호·성명 표만 읽어요. 스캔본(OCR)은 지원하지 않아요.
        </li>
        <li>
          <b className="text-ink">XLSX</b> 학년도·학년·반 표기, 셀에 삽입한 사진, 사진 바로 아래 ‘번호번 성명’ 캡션이
          있어야 해요.
        </li>
        <li>
          <b className="text-ink">함께 올리면</b> PDF 명단 기준으로 학년·반·번호·성명이 모두 일치하는 사진만 연결해요.
        </li>
        <li>
          <b className="text-ink">한도</b> 파일 하나당 16 MiB, 전체 34 MiB예요.
        </li>
      </ul>
      <p className="mt-3.5 rounded-[10px] bg-canvas px-3 py-2.5 text-xs leading-[18px] text-muted">
        파일은 이 컴퓨터의 로컬 서버로만 보내져요. 클라우드를 거치지 않고, 이 화면은 파일과 결과를 브라우저에 저장하지
        않아요.
      </p>
    </Card>
  );
}
