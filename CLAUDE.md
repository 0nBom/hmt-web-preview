# 프로젝트 규칙

## 검색
- 클라이언트에서 목록을 걸러 보여 주는 텍스트 검색은 `lib/search/hangul.ts`의 `createMatcher`를 쓴다(es-hangul 기반: 포함 검색 + 초성 검색 + 입력 중인 글자 검색). `String.includes`로 직접 맞추지 않는다.
- 같은 질의로 여러 항목을 맞출 때는 matcher를 한 번만 만들어 재사용한다(예: `const match = createMatcher(query); list.filter((x) => match(x.name))`).
- 서버가 검색해서 돌려주는 곳(계정 아이디 `q`, NEIS 학교 검색 등)은 서버 규칙을 따르므로 예외다.
