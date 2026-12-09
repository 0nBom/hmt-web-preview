/** 사이드바 너비 저장소. 드래그 중에는 메모리에서만 바꾸고, 끝났을 때 브라우저에 저장한다. */
export const SIDEBAR_DEFAULT = 221;
export const SIDEBAR_MIN = 200;
export const SIDEBAR_MAX = 420;

const KEY = "hmt.sidebar.width";
const listeners = new Set<() => void>();
let live: number | null = null;

export const clampWidth = (w: number) => Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, Math.round(w)));

function readStored(): number {
  try {
    const n = Number(localStorage.getItem(KEY));
    return Number.isFinite(n) && n > 0 ? clampWidth(n) : SIDEBAR_DEFAULT;
  } catch {
    return SIDEBAR_DEFAULT;
  }
}

const emit = () => listeners.forEach((l) => l());

export const subscribeWidth = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const getWidth = () => live ?? readStored();
export const getServerWidth = () => SIDEBAR_DEFAULT;

/** 드래그·키 입력 중의 너비. 저장은 하지 않는다. */
export function setLiveWidth(w: number) {
  live = clampWidth(w);
  emit();
}

/** 지금 너비를 브라우저에 저장한다(저장이 막혀 있어도 이번 화면에서는 유지된다). */
export function commitWidth() {
  if (live === null) return;
  try {
    localStorage.setItem(KEY, String(live));
  } catch {
    // 저장하지 못해도 이번 화면에서는 바뀐다.
  }
}

export function resetWidth() {
  live = SIDEBAR_DEFAULT;
  try {
    localStorage.removeItem(KEY);
  } catch {
    // 무시
  }
  emit();
}
