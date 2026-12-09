"use client";

import { useEffect, useRef } from "react";
import { toast, type ToastTone } from "@/lib/ui/toast";

type Text = { title?: string; message?: string };

/**
 * `value`가 생기거나 새 값으로 바뀔 때 토스트를 한 번 띄우는, 화면에는 아무것도 그리지 않는 컴포넌트.
 * 훅이 상태로만 들고 있는 오류·완료 결과를 `<Notice>` 자리에 그대로 바꿔 끼울 때 쓴다.
 *
 * - `value`는 상태로 든 값만 넘긴다. 새 오류 객체가 생길 때마다 다시 뜨므로, 렌더마다 새로 만든 객체를 넘기면 계속 뜬다.
 * - `value`가 `{ title, message }` 모양(DescribedError 등)이거나 문자열이면 그대로 쓰고, 아니면 `format`으로 바꾼다.
 */
export function ToastOnChange<T>({
  tone,
  value,
  format,
}: {
  tone: ToastTone;
  value: T | null | undefined;
  format?: (value: T) => Text;
}) {
  const formatRef = useRef(format);
  useEffect(() => {
    formatRef.current = format;
  });

  useEffect(() => {
    if (!value) return;
    const text: Text = formatRef.current ? formatRef.current(value) : typeof value === "string" ? { title: value } : (value as Text);
    toast[tone](text.title ?? (tone === "error" ? "문제가 생겼어요" : "완료했어요"), text.message);
  }, [value, tone]);

  return null;
}
