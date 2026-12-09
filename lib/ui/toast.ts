/** 화면 어디서든(컴포넌트·훅·이벤트 핸들러) 부를 수 있는 토스트 저장소. 표시는 <Toaster />가 맡는다. */
export type ToastTone = "success" | "error" | "warn" | "info";
export type ToastItem = { id: number; tone: ToastTone; title: string; message?: string };

const MAX_VISIBLE = 4;
const EMPTY: ToastItem[] = [];

let items: ToastItem[] = EMPTY;
let nextId = 1;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());

export const subscribeToasts = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const getToasts = () => items;
export const getServerToasts = () => EMPTY;

function push(tone: ToastTone, title: string, message?: string) {
  // 같은 내용이 이미 떠 있으면 새로 쌓지 않고 맨 뒤로 올려 타이머를 다시 시작한다(개발 모드의 이펙트 중복 실행 포함).
  const rest = items.filter((t) => !(t.tone === tone && t.title === title && t.message === message));
  const item: ToastItem = { id: nextId++, tone, title, message };
  items = [...rest, item].slice(-MAX_VISIBLE);
  emit();
  return item.id;
}

export function dismissToast(id: number) {
  if (!items.some((t) => t.id === id)) return;
  items = items.filter((t) => t.id !== id);
  emit();
}

export const toast = {
  success: (title: string, message?: string) => push("success", title, message),
  error: (title: string, message?: string) => push("error", title, message),
  warn: (title: string, message?: string) => push("warn", title, message),
  info: (title: string, message?: string) => push("info", title, message),
};
