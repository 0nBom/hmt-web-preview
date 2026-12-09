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

## 보안 학생 명단 등록·조회

학교 관리자 메뉴 → **학생 명단 등록·조회** (`/school/student-roster`). 빌드 시 `NEXT_PUBLIC_HMT_ROSTER_PI_SPKI`에 해당 학교 Pi의 공개 키(SPKI DER, 표준 base64 한 줄)를 설정하세요. Pi 운영자가 제공한 **공개 키만** 별도 신뢰 경로로 지문을 확인한 뒤 사용합니다. PEM 공개 키 변환: `openssl pkey -pubin -in pi-public.pem -outform DER | openssl base64 -A`. 키 교체 시 웹 재빌드가 필요합니다. 이 빌드는 하나의 Pi 키에 고정됩니다. 개인 키는 Pi에, 릴레이 자격 증명은 서버에만 둡니다. 키가 없거나 올바르지 않거나 WebCrypto를 사용할 수 없으면 파일 선택과 조회가 열리지 않습니다.

브라우저는 Pi에 직접 연결하지 않습니다. 같은 출처의 `POST /api/secure-roster/{preview,commit,lookup}`만 사용하며 기존 세션·CSRF 계층과 HTTPS를 유지합니다. 학교와 관리자 권한 확인은 신뢰하는 클라우드가 담당합니다. 클라우드는 작업 종류, 전송량, 처리 결과 상태를 알 수 있지만 정상 전송에서 이름·사진·파일·조회 조건은 읽지 못합니다. 악의적으로 변경된 웹 번들이나 감염된 단말에 대한 보호는 아닙니다.

각 요청은 새 AES-256-GCM 키와 12바이트 IV를 사용합니다. RSA-OAEP-SHA256으로 키를 감싸고 `{wrapped_key,iv,ciphertext}`를 보내며 응답 `{iv,ciphertext}`는 같은 키와 별도 IV로 인증·복호화합니다. AAD는 각각 `hmt-roster:v1:{op}:request`와 `hmt-roster:v1:{op}:response`입니다. 파일명과 `school_id`는 보내지 않습니다. XLSX/PDF **원본 합계 최대 2 MiB**(경계 포함); 이중 base64와 봉투가 플랫폼 한도를 넘지 않게 제한합니다. 릴레이 전체 본문 한도는 4 MiB(업로드 요청은 학교 래퍼용 128바이트 예약), 조회 요청은 32 KiB입니다. 파일을 잘라서 전송하거나 평문 시연 API로 재시도하지 않습니다.

**가상 자료로 확인하기** (테스트 학교·관리자만 사용):

1. 새 XLSX의 A1에 `2026학년도 2학년 1반`, A2에 직접 만든 단색 JPEG를 셀에 고정된 일반 그림으로 삽입하고 A3에 `1번 가상학생`을 입력합니다. 실제 학생 사진이나 운영 명단을 쓰지 마세요. 학년도 2026으로 선택하고 미리보기에서 학생 1명·사진 1장을 확인합니다.
2. 파일 또는 학년도를 바꾸면 확정이 사라지는지 확인합니다. 원본으로 다시 미리보고 등록을 명시적으로 확정한 뒤 `학생 한 명 조회`에서 `2026 / 2 / 1 / 1`을 입력합니다. 이름과 단색 사진을 확인하고 다른 번호로 조회하면 이전 결과가 남지 않아야 합니다.
3. 네트워크 패널에서 각 요청이 같은 출처이고 봉투 3개 필드만 있으며 응답에도 평문·이미지 URL이 없는지 확인합니다. 탭 숨기기, 메뉴 이동 후 뒤로 가기, 작업 전환 시 파일·미리보기·조회 결과가 사라져야 합니다. 오프라인·권한 거절·키 미설정 빌드에서 시연 명단이나 평문 재시도가 없어야 합니다.
4. `npm ci && npm run lint && npm run build`로 정적 검사를 수행합니다. 실제 왕복 검증에는 같은 키 쌍으로 설정된 테스트 Pi, 권한이 있는 세션, 클라우드 릴레이가 모두 필요합니다.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
