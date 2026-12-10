"use client";

import { useSyncExternalStore } from "react";
import { kstToday } from "@/lib/support/derive";

const noop = () => () => {};
/** 오늘 날짜(YYYY-MM-DD, 한국 시간). 서버에서 처음 그릴 때는 null이라 브라우저에서 채워진다. */
export const useToday = () => useSyncExternalStore(noop, () => kstToday(new Date()), () => null);
