import { QueryClient, isServer } from "@tanstack/react-query";
import { needsSession } from "@/lib/api/errors";
import { ApiError } from "@/lib/api/http";

/** 서버 오류·네트워크 오류만 두 번까지 다시 시도한다. 4xx(권한·없음·세션 만료)는 다시 보내도 같은 결과라 바로 실패로 둔다. */
function shouldRetry(failureCount: number, error: unknown) {
  if (failureCount >= 2) return false;
  if (needsSession(error)) return false;
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
  return true;
}

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // 화면을 열 때마다 새로 읽는다(기존 동작). 캐시는 돌아왔을 때 바로 보여 주고 같은 요청을 합치는 데 쓴다.
        // 거의 바뀌지 않는 데이터(관찰 양식·학년 색상·내 정보·권한)만 쿼리별로 staleTime을 길게 준다.
        staleTime: 0,
        gcTime: 5 * 60_000,
        // 열려 있는 입력 화면의 데이터가 갑자기 바뀌지 않도록 자동 재조회는 쿼리별로 켠다.
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        retry: shouldRetry,
      },
    },
  });
}

let browserClient: QueryClient | undefined;

/**
 * 서버에서는 요청마다 새로 만들고(요청 간 데이터가 섞이지 않게), 브라우저에서는 하나를 계속 쓴다.
 * 학생 이름·기록이 들어 있으므로 캐시는 메모리에만 둔다(persister·storage 금지).
 */
export function getQueryClient() {
  if (isServer) return makeQueryClient();
  browserClient ??= makeQueryClient();
  return browserClient;
}

/** 로그인·로그아웃·비밀번호 변경처럼 계정이 바뀔 때 이전 계정의 데이터가 남지 않도록 캐시를 모두 비운다. */
export function clearQueryCache() {
  browserClient?.clear();
}
