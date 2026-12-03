"use client";

import { useEffect, useState } from "react";
import { getObservationForm } from "@/lib/api/endpoints";
import { describeError, type DescribedError } from "@/lib/api/errors";
import type { ObservationForm } from "@/lib/api/types";

/** 관찰 입력 양식(영역·항목·강점·강도·장소)을 한 번 불러온다. */
export function useObservationForm() {
  const [form, setForm] = useState<ObservationForm | null>(null);
  const [error, setError] = useState<DescribedError | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const ctl = new AbortController();
    getObservationForm(ctl.signal)
      .then((f) => {
        setForm(f);
        setError(null);
      })
      .catch((e) => {
        if (ctl.signal.aborted) return;
        setError(describeError(e));
      });
    return () => ctl.abort();
  }, [tick]);

  return {
    form,
    error,
    reload: () => {
      setForm(null);
      setError(null);
      setTick((n) => n + 1);
    },
  };
}
