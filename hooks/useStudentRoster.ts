"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { confirmStudentRoster, getOverview } from "@/lib/api/endpoints";
import { describeError, type DescribedError } from "@/lib/api/errors";
import type { StudentRosterEntry } from "@/lib/api/types";
import { PhotoError, chunkSize, compressPhoto, matchPhotos, type RosterPhoto } from "@/lib/roster/photos";
import { MAX_ROSTER_BYTES } from "@/lib/roster/format";
import { FileReadError, readTable } from "@/lib/roster/xlsx";
import { parseStudents, parseTable, type ParseResult } from "@/lib/roster/students";

export type Source = "file" | "text";
type FileParsed = ParseResult & { ignoredColumns: number; used: string[] };
const EMPTY: FileParsed = { students: [], errors: [], ignoredColumns: 0, used: [] };

/** 한국 학년도는 3월에 시작한다(1·2월은 전 학년도). 날짜는 렌더가 아니라 이벤트·효과 안에서만 읽는다. */
export const currentSchoolYear = () => {
  const now = new Date();
  return now.getMonth() < 2 ? now.getFullYear() - 1 : now.getFullYear();
};

/**
 * 학생 명단 올리기: 파일(XLSX·CSV)이나 직접 입력을 학년·반·번호 목록으로 읽고, 확정하면 500명씩 나눠 서버에 보낸다.
 * 파일과 명단은 이 훅의 메모리에만 두고 storage·로그에 남기지 않는다. 중간에 실패하면 이미 보낸 만큼은 건너뛰고 이어서 보낸다.
 */
export function useStudentRoster() {
  const [source, setSource] = useState<Source>("file");
  const [file, setFile] = useState<File | null>(null);
  const [fileParsed, setFileParsed] = useState<FileParsed>(EMPTY);
  const [fileError, setFileError] = useState<string | undefined>();
  const [reading, setReading] = useState(false);
  const [text, setText] = useState("");
  const [year, setYear] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DescribedError | null>(null);
  const [sent, setSent] = useState(0);
  const [done, setDone] = useState<number | null>(null);
  const [photos, setPhotosState] = useState<File[]>([]);
  const [preparing, setPreparing] = useState(false);
  const compressed = useRef(new Map<File, RosterPhoto>());
  // 같은 학생에게는 다시 보내도 같은 student_id·valid_from을 쓴다(재시도해도 중복 등록되지 않게).
  // 파일을 다시 고르거나 입력을 고쳐도 비우지 않고, 등록이 끝났을 때만 비운다.
  const ids = useRef(new Map<string, string>());
  const validFromRef = useRef<string | null>(null);
  const yearRef = useRef("");
  const seq = useRef(0);

  const textParsed = useMemo(() => parseStudents(text), [text]);
  const active: ParseResult = source === "file" ? fileParsed : textParsed;
  const photoMatch = useMemo(() => matchPhotos(photos, active.students), [photos, active.students]);
  const yearNo = /^\d{4}$/.test(year) ? Number(year) : NaN;
  const yearError = year !== "" && Number.isNaN(yearNo) ? "4자리 숫자로 입력해 주세요. 예: 2026" : undefined;
  const ready = active.students.length > 0 && active.errors.length === 0 && !Number.isNaN(yearNo) && confirmed && !busy && !reading;

  const resetResult = () => {
    setDone(null);
    setError(null);
    setSent(0);
    setConfirmed(false);
  };

  // 학년도 기본값은 올해(3월 시작). 날짜는 렌더가 아니라 마운트 뒤에 한 번만 정한다.
  useEffect(() => {
    const t = setTimeout(() => {
      if (yearRef.current === "") {
        yearRef.current = String(currentSchoolYear());
        setYear(yearRef.current);
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  /** 학년도를 바꾸면 이어 올리던 진행 상태를 처음부터 다시 시작한다. 함수 모양은 렌더마다 같다. */
  const changeYear = useCallback((v: string) => {
    if (v !== yearRef.current) {
      setSent(0);
      setConfirmed(false);
      setDone(null);
    }
    yearRef.current = v;
    setYear(v);
  }, []);

  const choose = useCallback(async (next: File | null) => {
    const id = ++seq.current;
    setFile(next);
    setFileParsed(EMPTY);
    setFileError(undefined);
    setDone(null);
    setError(null);
    setSent(0);
    setConfirmed(false);
    if (!next) return;
    if (next.size > MAX_ROSTER_BYTES) {
      setFileError("파일은 1 MiB 이하여야 해요.");
      return;
    }
    setReading(true);
    try {
      const parsed = parseTable(await readTable(next));
      if (id !== seq.current) return;
      setFileParsed(parsed);
      if (parsed.students.length === 0 && parsed.errors.length === 0) setFileError("읽을 수 있는 학생이 없어요. 양식을 확인해 주세요.");
    } catch (e) {
      if (id !== seq.current) return;
      setFileError(e instanceof FileReadError ? e.message : "파일을 읽지 못했어요. 양식을 확인해 주세요.");
    } finally {
      if (id === seq.current) setReading(false);
    }
  }, []);

  const submit = useCallback(async () => {
    if (!ready) return;
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      const { school } = await getOverview();
      const validFrom = (validFromRef.current ??= new Date().toISOString());
      setPreparing(true);
      const photoOf = new Map<number, RosterPhoto>();
      for (const [line, f] of photoMatch.byLine) {
        let p = compressed.current.get(f);
        if (!p) {
          p = await compressPhoto(f);
          compressed.current.set(f, p);
        }
        photoOf.set(line, p);
      }
      setPreparing(false);
      const entries: StudentRosterEntry[] = active.students.map((s) => {
        const key = `${yearNo}-${s.grade}-${s.class_no}-${s.student_no}`;
        let studentId = ids.current.get(key);
        if (!studentId) {
          studentId = crypto.randomUUID();
          ids.current.set(key, studentId);
        }
        const photo = photoOf.get(s.line);
        return { student_id: studentId, school_id: school.school_id, academic_year: yearNo, grade: s.grade, class_no: s.class_no, student_no: s.student_no, ...(s.name ? { name: s.name } : {}), valid_from: validFrom, ...(photo ? { photo } : {}) };
      });
      // 500명·사진 50장·본문 크기 한도에 맞춰 나눠 보낸다. 같은 입력이면 나누는 방식도 같아서 이어 올리기가 맞는다.
      for (let at = sent; at < entries.length; ) {
        const n = chunkSize(entries, at);
        await confirmStudentRoster(entries.slice(at, at + n));
        at += n;
        setSent(at);
      }
      setDone(entries.length);
      setSent(0);
      setConfirmed(false);
      setText("");
      setFile(null);
      setFileParsed(EMPTY);
      setPhotosState([]);
      compressed.current = new Map();
      ids.current = new Map();
      validFromRef.current = null;
    } catch (e) {
      setError(e instanceof PhotoError ? { title: "사진을 확인해 주세요", message: e.message } : describeError(e));
    } finally {
      setPreparing(false);
      setBusy(false);
    }
  }, [ready, active.students, yearNo, sent, photoMatch]);

  /** 학년·반별 인원(미리보기 요약) */
  const classes = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of active.students) map.set(`${s.grade}-${s.class_no}`, (map.get(`${s.grade}-${s.class_no}`) ?? 0) + 1);
    return [...map.entries()]
      .map(([k, n]) => ({ grade: Number(k.split("-")[0]), class_no: Number(k.split("-")[1]), count: n }))
      .sort((a, b) => a.grade - b.grade || a.class_no - b.class_no);
  }, [active.students]);

  return {
    source, setSource: (s: Source) => { setSource(s); resetResult(); },
    file, choose, fileError, reading, ignoredColumns: fileParsed.ignoredColumns, usedColumns: fileParsed.used,
    text, setText: (v: string) => { setText(v); setDone(null); setSent(0); setConfirmed(false); },
    year, setYear: changeYear, yearError, hasYear: !Number.isNaN(yearNo),
    photos, photoMatch, preparing,
    setPhotos: (files: File[]) => { setPhotosState(files); setDone(null); setSent(0); setConfirmed(false); },
    confirmed, setConfirmed, active, classes, ready, busy, error, sent, done, submit,
  };
}
