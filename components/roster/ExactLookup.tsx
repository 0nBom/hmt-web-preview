"use client";

import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { TextField } from "@/components/ui/TextField";
import { secureLookup } from "@/lib/roster/secure";

import { ApiError } from "@/lib/api/http";

const fields = [["year", "학년도"], ["grade", "학년"], ["classroom", "반"], ["number", "번호"]] as const;
const empty = { year: "", grade: "", classroom: "", number: "" };
type Outcome = { status: "pending" | "missing" | "unavailable" | "error" } | { status: "found"; student: { name: string; photo: string | null } };

export function ExactLookup({ piKey }: { piKey: CryptoKey }) {
  const [values, setValues] = useState(empty);
  const [current, setOutcome] = useState<Outcome | null>(null);
  const [sessionKey, setSessionKey] = useState(piKey);
  const active = useRef<AbortController | null>(null);
  if (sessionKey !== piKey) {
    setSessionKey(piKey);
    setValues(empty);
    setOutcome(null);
  }
  const valid = fields.every(([field]) => /^\d+$/.test(values[field])) &&
    Number(values.year) >= 2000 && Number(values.year) <= 2100 &&
    Number(values.grade) >= 1 && Number(values.grade) <= 12 &&
    Number(values.classroom) >= 1 && Number(values.classroom) <= 99 &&
    Number(values.number) >= 1 && Number(values.number) <= 999;

  useLayoutEffect(() => () => {
    active.current?.abort();
    active.current = null;
  }, [piKey]);

  function invalidate() {
    active.current?.abort();
    active.current = null;
    setOutcome(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setOutcome({ status: "pending" });
    try {
      const { year, grade, classroom, number } = values;
      const student = await secureLookup(piKey, {
        year: Number(year), grade: Number(grade), classroom: Number(classroom), number: Number(number),
      }, controller.signal);
      if (active.current === controller) setOutcome({ status: "found", student });
    } catch (error) {
      if (active.current !== controller) return;
      const status = error instanceof ApiError ? error.status : undefined;
      setOutcome({ status: status === 404 ? "missing" : status === 503 ? "unavailable" : "error" });
    } finally {
      if (active.current === controller) active.current = null;
    }
  }

  return (
    <Card>
      <CardHeader title="학생 개별 조회" />
      <form onSubmit={submit} autoComplete="off" className="space-y-4 px-4 pb-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {fields.map(([field, label]) => (
            <TextField key={field} id={`lookup-${field}`} label={label} inputMode="numeric" pattern="[0-9]+" required
              value={values[field]} onChange={(event) => {
                invalidate();
                setValues({ ...values, [field]: event.target.value });
              }} />
          ))}
        </div>
        <div className="flex gap-2">
          <Button type="submit" variant="primary" disabled={!valid || current?.status === "pending"}>조회</Button>
          <Button type="button" onClick={() => { invalidate(); setValues(empty); }}>초기화</Button>
        </div>
        <div role="status">
          {current?.status === "pending" && "학생을 조회하고 있어요…"}
          {current?.status === "missing" && "입력한 학년도·학년·반·번호와 일치하는 학생이 없어요."}
          {current?.status === "unavailable" && "지금은 명부에 연결할 수 없어요. 잠시 후 다시 시도해 주세요."}
          {current?.status === "error" && "학생을 조회하지 못했어요. 다시 시도해 주세요."}
          {current?.status === "found" && (
            <div className="flex items-center gap-3">
              {current.student.photo && (
                // Keep the decrypted JPEG in the browser; do not use an image proxy.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`data:image/jpeg;base64,${current.student.photo}`} alt="학생 사진" className="size-20 rounded-lg object-cover" />
              )}
              <strong>{current.student.name}</strong>
            </div>
          )}
        </div>
      </form>
    </Card>
  );
}
