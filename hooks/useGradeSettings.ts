"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getGradeSettings, saveGradeColor } from "@/lib/api/endpoints";
import { describeError, type DescribedError } from "@/lib/api/errors";
import type { SchoolGradeSetting } from "@/lib/api/types";

type Status = "loading" | "ready" | "error";

/** 학년별 체육복 색 조회·저장. 저장은 한 학년씩 보낸다. */
export function useGradeSettings() {
  const [status, setStatus] = useState<Status>("loading");
  const [grades, setGrades] = useState<SchoolGradeSetting[]>([]);
  const [loadError, setLoadError] = useState<DescribedError | null>(null);
  const [busyGrade, setBusyGrade] = useState<number | null>(null);
  const [error, setError] = useState<DescribedError | null>(null);
  const [savedGrade, setSavedGrade] = useState<number | null>(null);
  const seq = useRef(0);

  const load = useCallback(async () => {
    const id = ++seq.current;
    setStatus("loading");
    setLoadError(null);
    try {
      const data = await getGradeSettings();
      if (id !== seq.current) return;
      setGrades(data.grades);
      setStatus("ready");
    } catch (e) {
      if (id !== seq.current) return;
      setLoadError(describeError(e));
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => {
      clearTimeout(t);
      seq.current += 1;
    };
  }, [load]);

  const save = useCallback(
    async (grade: number, color: string | null) => {
      if (busyGrade !== null) return;
      setBusyGrade(grade);
      setError(null);
      setSavedGrade(null);
      try {
        const next = await saveGradeColor(grade, color);
        setGrades((list) => list.map((g) => (g.grade === next.grade ? next : g)));
        setSavedGrade(grade);
      } catch (e) {
        setError(describeError(e));
      } finally {
        setBusyGrade(null);
      }
    },
    [busyGrade],
  );

  return { status, grades, loadError, busyGrade, error, savedGrade, reload: load, save };
}
