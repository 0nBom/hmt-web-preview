"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { confirmStudentRoster, getOverview } from "@/lib/api/endpoints";
import { describeError, type DescribedError } from "@/lib/api/errors";
import { PhotoError, compressPhoto, type RosterPhoto } from "@/lib/roster/photo";
import { queryKeys } from "@/lib/query/keys";
import { currentSchoolYear } from "@/hooks/useStudentRoster";

export type AddedStudent = { grade: number; class_no: number; student_no: number; name: string; photo: boolean };
type Field = "year" | "grade" | "classNo" | "studentNo" | "name";
type Values = Record<Field, string>;

const intIn = (v: string, min: number, max: number) => (/^\d{1,4}$/.test(v) && Number(v) >= min && Number(v) <= max ? Number(v) : null);

/**
 * 학생 한 명을 학년·반·번호·이름과 사진으로 직접 등록한다.
 * 학생 ID와 확정 시각은 값이 바뀌기 전까지 그대로 써서, 실패 뒤 다시 눌러도 중복 등록되지 않는다.
 * 등록하면 이름·사진만 비우고 학년·반은 두며 번호는 하나 올려서 이어서 입력하기 쉽게 한다.
 */
export function useStudentAdd() {
  const client = useQueryClient();
  const [values, setValues] = useState<Values>({ year: "", grade: "", classNo: "", studentNo: "", name: "" });
  const [photo, setPhoto] = useState<RosterPhoto | null>(null);
  const [photoName, setPhotoName] = useState("");
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DescribedError | null>(null);
  const [added, setAdded] = useState<AddedStudent | null>(null);
  const attempt = useRef<{ id: string; validFrom: string } | null>(null);
  const seq = useRef(0);

  // 학년도 기본값은 올해(3월 시작). 마운트 뒤에 한 번만 정한다.
  useEffect(() => {
    const t = setTimeout(() => setValues((v) => (v.year === "" ? { ...v, year: String(currentSchoolYear()) } : v)), 0);
    return () => clearTimeout(t);
  }, []);

  const set = useCallback((field: Field, value: string) => {
    attempt.current = null;
    setError(null);
    setAdded(null);
    setValues((v) => ({ ...v, [field]: value }));
  }, []);

  const choosePhoto = useCallback(async (file: File | null) => {
    const id = ++seq.current;
    attempt.current = null;
    setError(null);
    setPhotoError(null);
    setPhoto(null);
    setPhotoName("");
    if (!file) return;
    try {
      const p = await compressPhoto(file);
      if (id !== seq.current) return;
      setPhoto(p);
      setPhotoName(file.name);
    } catch (e) {
      if (id === seq.current) setPhotoError(e instanceof PhotoError ? e.message : "사진을 읽지 못했어요.");
    }
  }, []);

  const year = intIn(values.year, 2000, 2100);
  const grade = intIn(values.grade, 1, 6);
  const classNo = intIn(values.classNo, 1, 99);
  const studentNo = intIn(values.studentNo, 1, 999);
  const name = values.name.trim();
  const errors = {
    year: values.year !== "" && year === null ? "2000~2100 사이 숫자예요." : undefined,
    grade: values.grade !== "" && grade === null ? "1~6" : undefined,
    classNo: values.classNo !== "" && classNo === null ? "1~99" : undefined,
    studentNo: values.studentNo !== "" && studentNo === null ? "1~999" : undefined,
  };
  const canSubmit = year !== null && grade !== null && classNo !== null && studentNo !== null && name !== "" && !busy;

  const submit = useCallback(async () => {
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    setAdded(null);
    try {
      const { school } = await getOverview();
      attempt.current ??= { id: crypto.randomUUID(), validFrom: new Date().toISOString() };
      await confirmStudentRoster([
        {
          student_id: attempt.current.id,
          school_id: school.school_id,
          academic_year: year,
          grade,
          class_no: classNo,
          student_no: studentNo,
          name,
          valid_from: attempt.current.validFrom,
          ...(photo ? { photo } : {}),
        },
      ]);
      // 캐시된 학생 목록은 낡은 값이 된다.
      void client.invalidateQueries({ queryKey: queryKeys.students.all });
      setAdded({ grade, class_no: classNo, student_no: studentNo, name, photo: photo !== null });
      attempt.current = null;
      seq.current += 1;
      setPhoto(null);
      setPhotoName("");
      setValues((v) => ({ ...v, name: "", studentNo: String(studentNo + 1) }));
    } catch (e) {
      setError(describeError(e));
    } finally {
      setBusy(false);
    }
  }, [canSubmit, year, grade, classNo, studentNo, name, photo, client]);

  return { values, set, errors, photo, photoName, photoError, choosePhoto, busy, error, added, canSubmit, submit };
}
