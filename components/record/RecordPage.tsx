"use client";

import { useEffect, useState } from "react";
import { loadAccess } from "@/lib/api/access";
import { MyHistoryView } from "./MyHistoryView";
import { RecordView } from "./RecordView";

/** 관찰 기록하기와 내 기록 히스토리를 한 화면에 둔다. 기록을 쓸 수 있는 계정에만 히스토리를 이어서 보여 준다. */
export function RecordPage() {
  const [withHistory, setWithHistory] = useState(false);
  useEffect(() => {
    let alive = true;
    loadAccess().then((a) => alive && setWithHistory(a.canWriteObservations));
    return () => {
      alive = false;
    };
  }, []);
  return (
    <>
      <RecordView fill={!withHistory} />
      {withHistory ? <div className="mt-8 space-y-4"><MyHistoryView embedded /></div> : null}
    </>
  );
}
