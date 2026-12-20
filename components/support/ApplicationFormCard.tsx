"use client";

import { useState, type ReactNode } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { ApplicationFields, MeetingApplicationForm } from "@/lib/api/types";
import { options, s } from "./ReferralSheet";

type Group = "benefits" | "family" | "student_status" | "academic" | "emotional" | "care" | "economic";
type TextKey = Exclude<keyof ApplicationFields, Group | "gender" | "application_date">;

/** 서버가 날짜(2026-12-16)로 주는 신청일을 "2026. 12. 16."로 보여 준다. 없으면 빈 칸 모양을 둔다. */
const dateText = (iso: string | null) => {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[1]}. ${Number(m[2])}. ${Number(m[3])}.` : "20　　 .　　 .　　 .";
};

/** 서버로 보낼 칸. 신청일은 서버가 정하므로 뺀다. */
export function applicationPayload(fields: ApplicationFields): Partial<ApplicationFields> {
  const { application_date, ...rest } = fields;
  void application_date;
  return rest;
}

/** 회의 시작 때 서버가 채워 준 교내 학생맞춤통합지원 신청서. 학생 정보는 고칠 수 없고, 나머지 칸은 입력해 저장한다. */
export function ApplicationFormCard({ form, value, onChange, readOnly, onPdf, pdfBusy, dirty }: {
  form: MeetingApplicationForm;
  value: ApplicationFields;
  onChange: (next: ApplicationFields) => void;
  readOnly: boolean;
  /** PDF 받기. 저장하지 않은 수정이 있으면(dirty) 눌리지 않는다. */
  onPdf: () => void;
  pdfBusy: boolean;
  dirty: boolean;
}) {
  const update = <K extends keyof ApplicationFields>(key: K, next: ApplicationFields[K]) => onChange({ ...value, [key]: next });
  const text = (key: TextKey, label: string, long = false) => {
    const props = { name: key, "aria-label": label, value: value[key], maxLength: long ? 2000 : 160, className: s.input, disabled: readOnly };
    return long
      ? <textarea {...props} rows={3} onChange={(e) => update(key, e.target.value)} />
      : <input {...props} onChange={(e) => update(key, e.target.value)} />;
  };
  const choices = (key: Group) => <div className={s.choices}>{options[key].map((item) => {
    const checked = value[key].includes(item);
    return <label key={item} className={s.choice}>
      <input type="checkbox" name={key} value={item} checked={checked} disabled={readOnly}
        onChange={(e) => update(key, e.target.checked ? [...value[key], item] : value[key].filter((x) => x !== item))} />{item}
    </label>;
  })}</div>;
  const group = (key: Group, title: string, other?: TextKey) =>
    <tr><th scope="row" className={s.label}>{title}</th><td colSpan={7}>{choices(key)}{other && <div className={s.detail}>기타 내용: {text(other, `${title} 기타 내용`)}</div>}</td></tr>;
  const h = (title: string, extra: { rowSpan?: number; colSpan?: number } = {}) => <th scope="col" className={s.label} {...extra}>{title}</th>;
  const rowHead = (title: string, rowSpan: number): ReactNode => <th scope="rowgroup" rowSpan={rowSpan} className={s.label}>{title}</th>;
  const [open, setOpen] = useState(true);
  const recorders = form.recorders ?? [];

  return (
    <Card id="meeting-application" className="p-[22px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-bold leading-6 text-ink">학생맞춤통합지원 신청서</h2>
          <p className="text-[13px] leading-5 text-muted">
            회의를 시작하면 서버가 학생·신청 사유·신청일을 채워 줘요. 나머지는 직접 확인해 입력하고, 서명은 인쇄한 뒤 받아요.
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setOpen((o) => !o)} aria-expanded={open}>{open ? "접기" : "펼치기"}</Button>
          <Button onClick={onPdf} disabled={pdfBusy || dirty} title={dirty ? "수정한 내용을 임시 저장한 뒤 받을 수 있어요" : undefined}>
            <Download aria-hidden className="mr-1.5 size-4" />{pdfBusy ? "만드는 중…" : "PDF 받기"}
          </Button>
        </div>
      </div>
      {dirty && !readOnly ? <p className="mt-2 text-xs text-muted">수정한 내용이 아직 저장되지 않았어요. 임시 저장하거나 회의를 종료하면 함께 저장돼요.</p> : null}

      {open ? (
        <article className={`${s.sheet} mt-4`} aria-label="학생맞춤통합지원 신청서">
          <h3 className={s.title}>학생맞춤통합지원 신청서<small>(교(직)원→교내 협의체)</small></h3>
          <div className={s.scroll}>
            <fieldset disabled={readOnly} className="m-0 min-w-0 border-0 p-0">
              <table className={s.table}>
                {recorders.length > 0 ? <>
                  <caption className="sr-only">학생에 대한 기록을 작성한 사람 목록</caption>
                  <colgroup><col /><col /><col /></colgroup>
                  <thead><tr>{h("기록자명")}{h("직위")}{h("학생과의 관계")}</tr></thead>
                  <tbody>{recorders.map((r, i) => <tr key={i}><td>{r.name || "이름 없음"}</td><td>{r.position}</td><td>{r.relationship}</td></tr>)}</tbody>
                </> : <>
                  <caption className="sr-only">신청자 정보</caption>
                  <colgroup><col className={s.c1} /><col /><col className={s.c1} /><col /><col className={s.c1} /><col /></colgroup>
                  <tbody>
                    <tr>{h("신청자명")}<td>{text("applicant_name", "신청자명")}</td>{h("직위")}<td>{text("position", "직위")}</td>{h("학생과의 관계")}<td>{text("relationship", "학생과의 관계")}</td></tr>
                  </tbody>
                </>}
              </table>

              <table className={`${s.table} ${s.gap}`} style={{ minWidth: "56rem" }}>
                <caption className="sr-only">대상 학생 정보와 기본사항·어려움</caption>
                <colgroup><col className={s.c1} /><col className={s.c2} /><col /><col className={s.c3} /><col style={{ width: "6.5em" }} /><col className={s.c4} /><col style={{ width: "10em" }} /><col className={s.c5} /><col style={{ width: "8em" }} /></colgroup>
                <tbody>
                  <tr>{h("성명(대상 학생)")}<td colSpan={2}>{form.student_name}</td>{h("학년/반")}<td className="whitespace-nowrap">{form.grade}학년 {form.class_no}반</td>{h("생년월일")}<td>{text("birth_date", "생년월일")}</td>{h("성별")}
                    <td><select aria-label="성별" name="gender" value={value.gender} disabled={readOnly} className={s.input} onChange={(e) => update("gender", e.target.value as ApplicationFields["gender"])}>
                      <option value="">선택해 주세요</option><option>남</option><option>여</option></select></td></tr>
                  <tr>{rowHead("연락처", 2)}{h("학생")}<td colSpan={3}>{text("student_phone", "학생 연락처")}</td>{h("주소", { rowSpan: 2 })}<td colSpan={3} rowSpan={2}>{text("address", "주소")}</td></tr>
                  <tr>{h("보호자")}<td colSpan={3}>{text("guardian_phone", "보호자 연락처")}</td></tr>

                  <tr>{rowHead("학생 기본사항", 4)}{h("구분")}<th scope="col" colSpan={7} className={s.label}>항목(해당 시 체크, 중복 체크 가능)</th></tr>
                  {group("benefits", "기초수급 보장현황")}{group("family", "가족현황", "family_other")}{group("student_status", "학생현황", "student_other")}

                  <tr>{rowHead("학생 어려움", 6)}{h("구분")}<th scope="col" colSpan={7} className={s.label}>항목(해당 시 체크, 중복 체크 가능)</th></tr>
                  {group("academic", "학업", "academic_other")}{group("emotional", "심리·정서", "emotional_other")}{group("care", "돌봄·안전·건강", "care_other")}{group("economic", "경제·생활", "economic_other")}
                  <tr><th scope="row" className={s.label}>기타</th><td colSpan={7}>{text("difficulty_other", "학생 어려움 기타 내용")}</td></tr>
                </tbody>
              </table>

              <table className={`${s.table} ${s.gap}`}>
                <caption className="sr-only">신청 사유와 지원 요청 사항</caption>
                <colgroup><col className={s.c1} /><col /></colgroup>
                <tbody>
                  <tr className={s.paragraph}><th scope="row" className={s.label}>신청 사유</th><td><small>※ 학생의 어려움 체크 항목을 중심으로 설명</small>{text("reason", "신청 사유", true)}</td></tr>
                  <tr className={s.paragraph}><th scope="row" className={s.label}>지원 요청 사항</th><td>{text("support_request", "지원 요청 사항", true)}</td></tr>
                </tbody>
              </table>
            </fieldset>

            <div className={s.footer}>
              <p>위 학생을 학생맞춤통합지원 대상 학생으로 신청합니다.</p>
              <p>{dateText(value.application_date)}</p>
              <strong>{recorders.length > 0 ? `기록자 ${recorders.length}명 (명단 별지 참고)` : `신청자: ${value.applicant_name || "　　　　"} (서명)`}</strong>
            </div>
          </div>
        </article>
      ) : null}
    </Card>
  );
}
