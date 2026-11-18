/** 같은 키가 두 번 나오면 처음 것만 남긴다. 목록 화면이 React key를 겹치지 않게 쓰려고 응답을 한 번 거른다. */
export function uniqueBy<T>(items: T[], key: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const k = key(item);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
