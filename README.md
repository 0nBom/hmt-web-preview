This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## 학생맞춤통합지원 연계 의뢰서

사례회의 결정 기록에서 **필요해요**를 선택하면 서버의 학교·학생 정보로 의뢰서를 엽니다. 작성 중인 내용은 브라우저 저장소에 보관하지 않으며, 닫거나 관찰 유지로 바꾸면 지워집니다. PDF 다운로드 또는 인쇄는 교육청 전송과 별개입니다.

**관할 교육청에 전송** 버튼은 회의 결정 기록에서 지원 단계를 선택하고 의뢰서의 필수 항목을 모두 작성해야 활성화됩니다. 의뢰서 아래에 남은 항목이 표시됩니다. 작성 중에도 지원 단계 선택 없이 PDF 다운로드와 인쇄가 가능합니다.

- 설립구분, 주무부서명, 주무부장 성명, 사무실 연락처와 학생의 생년월일, 성별, 학생·보호자 연락처, 주소를 입력합니다.
- 학교에서 지원한 서비스의 구체적 내용을 입력합니다. 지원 이력이 없다면 서비스를 선택하지 않고 ‘지원 이력 없음’이라고 기재합니다. 학생 기본사항과 어려움은 해당 시에만 선택하며, ‘기타’를 선택하면 해당 항목의 기타 내용도 입력합니다.
- 서비스 이용 및 개인정보 수집·이용·제공 동의를 확인하고 동의자 성명(관계), 의뢰 사유 및 학교 의견을 입력합니다. 교육지원청 지원 요청 사항은 한 가지 이상 선택하며, ‘기타’를 선택하면 요청 내용도 입력합니다.

진행 중인 회의에서 선택한 지원 단계가 아직 저장되지 않았다면 전송 확인 후 회의 결정 기록을 임시 저장합니다. 회의는 확정하지 않습니다. 회의당 한 건만 전송할 수 있으며 교육청 담당자는 `/platform/referrals`에서 수신 목록과 선택한 의뢰서를 열람합니다.

PDF 다운로드나 전송을 기다리다가 다른 메뉴로 이동해도, 요청이 끝난 뒤 회의로 돌아오면 의뢰서와 회의 결정 버튼은 다시 조작할 수 있습니다. 이미 접수된 의뢰서는 다시 전송할 수 없습니다.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
