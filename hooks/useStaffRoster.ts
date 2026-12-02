"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getStaffRoster, replaceStaffRoster } from "@/lib/api/endpoints";
import { describeError, type DescribedError } from "@/lib/api/errors";
import type { StaffRoster } from "@/lib/api/types";
import { MAX_ROSTER_BYTES, toBase64 } from "@/lib/roster/format";

type Status = "loading" | "ready" | "error";

/** 교직원 명단 화면 상태. 업로드한 파일은 base64로 바꿔 보내고, 파일·내용은 이 훅의 메모리에만 둔다(storage 금지). */
export function useStaffRoster() {
  const [status, setStatus] = useState<Status>("loading");
  const [roster, setRoster] = useState<StaffRoster | null>(null);
  const [loadError, setLoadError] = useState<DescribedError | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | undefined>();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<DescribedError | null>(null);
  const [uploaded, setUploaded] = useState<StaffRoster | null>(null);
  const seq = useRef(0);

  const load = useCallback(async () => {
    const id = ++seq.current;
    setStatus("loading");
    setLoadError(null);
    try {
      const data = await getStaffRoster();
      if (id !== seq.current) return;
      setRoster(data.roster);
      setStatus("ready");
    } catch (e) {
      if (id !== seq.current) return;
      setStatus("error");
      setLoadError(describeError(e));
    }
  }, []);

  useEffect(() => {
    // 마운트 직후 한 번 불러온다.
    const t = setTimeout(load, 0);
    return () => {
      clearTimeout(t);
      seq.current += 1;
    };
  }, [load]);

  const choose = useCallback((next: File | null) => {
    setFile(next);
    setUploaded(null);
    setUploadError(null);
    setFileError(next && next.size > MAX_ROSTER_BYTES ? "파일은 1 MiB 이하여야 해요." : undefined);
  }, []);

  const upload = useCallback(async () => {
    if (!file || uploading || fileError) return;
    setUploading(true);
    setUploadError(null);
    setUploaded(null);
    try {
      const result = await replaceStaffRoster(await toBase64(file));
      setUploaded(result);
      setRoster(result);
      setFile(null);
    } catch (e) {
      setUploadError(describeError(e));
    } finally {
      setUploading(false);
    }
  }, [file, uploading, fileError]);

  return { status, roster, loadError, reload: load, file, fileError, choose, uploading, uploadError, uploaded, upload };
}
