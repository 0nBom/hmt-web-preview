# 프로젝트 규칙

## 검색
- 클라이언트에서 목록을 걸러 보여 주는 텍스트 검색은 `lib/search/hangul.ts`의 `createMatcher`를 쓴다(es-hangul 기반: 포함 검색 + 초성 검색 + 입력 중인 글자 검색). `String.includes`로 직접 맞추지 않는다.
- 같은 질의로 여러 항목을 맞출 때는 matcher를 한 번만 만들어 재사용한다(예: `const match = createMatcher(query); list.filter((x) => match(x.name))`).
- 서버가 검색해서 돌려주는 곳(계정 아이디 `q`, NEIS 학교 검색 등)은 서버 규칙을 따르므로 예외다.

## 서버 데이터(TanStack Query)
- API 조회는 `useQuery`/`useInfiniteQuery`로 하고, 직접 `useState`+`useEffect`+`seq`로 로딩·오류를 관리하지 않는다. `queryFn`에는 `signal`을 넘긴다.
- 쿼리 키는 `lib/query/keys.ts`의 `queryKeys`에서만 만든다. 같은 데이터는 같은 키를 나눠 쓴다(예: 학년별 색상은 `useGradeColors`와 `useGradeSettings`가 공유).
- 저장·삭제처럼 서버 데이터를 바꾸는 곳은 성공 뒤 관련 키를 무효화한다(`lib/query/invalidate.ts` 참고). 응답이 곧 새 값이면 `setQueryData`로 반영한다.
- 학생 이름·기록이 캐시에 들어 있으므로 persister(localStorage 등)를 붙이지 않는다. 로그인·로그아웃·비밀번호 변경 때는 `clearQueryCache()`로 캐시를 비운다.
- 기본 `staleTime`은 0(화면을 열 때마다 새로 읽음)이고 포커스·재연결 자동 재조회는 꺼 둔다. 거의 안 바뀌는 데이터(관찰 양식·학년 색상·내 정보·권한)만 쿼리별로 `staleTime`을 길게 준다.
- 401은 HTTP 계층(`lib/api/http.ts`)이 로그인 화면으로 보낸다. 4xx·세션 오류는 재시도하지 않는다(`lib/query/client.ts`).
- `version`으로 낙관적 잠금을 하는 화면(사례회의 상세)은 낡은 version으로 저장하지 않도록 `staleTime: 0, gcTime: 0`으로 매번 새로 읽는다.
