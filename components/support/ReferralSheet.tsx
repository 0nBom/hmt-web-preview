"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import type { ReferralPayload, ReferralPrefill } from "@/lib/api/referrals";
import { kst } from "@/lib/support/derive";
import "./ReferralSheet.css";

/** 전역 CSS(ReferralSheet.css)의 클래스 이름 */
export const s = Object.fromEntries(["sheet", "form", "title", "scroll", "table", "gap", "label", "c1", "c2", "c3", "c4", "c5", "footer", "input", "choices", "choice", "detail", "printOnly", "paragraph", "box", "on", "off"].map(n => [n, `rf-${n}`])) as Record<"sheet" | "form" | "title" | "scroll" | "table" | "gap" | "label" | "c1" | "c2" | "c3" | "c4" | "c5" | "footer" | "input" | "choices" | "choice" | "detail" | "printOnly" | "paragraph" | "box" | "on" | "off", string>;

export const options = {
  benefits: ["기초생활수급자", "법정한부모", "법정차상위", "기타 저소득"],
  family: ["부모", "한부모(부/모)", "조부모(조부/조모)", "소년소녀가장", "친척", "시설 또는 쉼터", "가족돌봄 아동청소년", "기타"],
  student_status: ["다문화", "특수교육대상자", "북한이탈주민보호대상자", "난민인정자", "기타"],
  academic: ["기초학습 부족", "교과 부족", "학업 중단 위기", "기타"],
  emotional: ["우울", "불안", "ADHD(주의력결핍 과잉행동장애)", "무기력", "분노/폭력", "기타"],
  care: ["학대(방임)", "결식", "급작스러운 보호자 사망, 이혼, 실직 등", "부모의 양육 환경(알코올중독, 장애 등)", "자해 및 자살 시도", "학교폭력", "성폭력", "질병", "비만", "기타"],
  economic: ["경제적 어려움", "기타"],
  school_services: ["학업 지원", "심리·정서 지원", "돌봄·안전·건강 지원", "경제·생활 지원"],
  request_academic: ["두드림 학교", "학습클리닉", "학업중단 숙려제 관련", "대안교육 관련"],
  request_emotional: ["심리치료 및 상담비 지원", "위(Wee) 센터 연계 상담"],
  request_care: ["아동학대 관련", "학교폭력 관련", "성 관련", "장애학생 인권 보호 및 인권침해 예방 관련", "학생 건강 관련"],
  request_economic: ["교육비", "교육급여", "교육복지우선지원사업", "긴급지원비 지원", "기타 맞춤형 지원"],
  request_misc: ["기타"],
};
type Group = keyof typeof options;
type TextKey = Exclude<keyof ReferralPayload, Group | "consent">;

const requiredFields: Partial<Record<TextKey, string>> = {
  establishment: "설립구분", department: "주무부서명", department_head: "주무부장 성명", office_phone: "연락처(사무실)",
  birth_date: "생년월일", gender: "성별", student_phone: "학생 연락처", guardian_phone: "보호자 연락처", address: "주소",
  school_service_detail: "학교에서 지원한 서비스 구체적 내용(이력이 없으면 ‘지원 이력 없음’)",
  consenter: "동의자 성명(관계)", opinion: "의뢰 사유 및 학교 의견",
};
const otherFields: Partial<Record<TextKey, [Group, string]>> = {
  family_other: ["family", "가족현황 기타 내용"], student_other: ["student_status", "학생현황 기타 내용"],
  academic_other: ["academic", "학업 기타 내용"], emotional_other: ["emotional", "심리·정서 기타 내용"],
  care_other: ["care", "돌봄·안전·건강 기타 내용"], economic_other: ["economic", "경제·생활 기타 내용"],
  request_other: ["request_misc", "교육지원청 지원 요청 기타 내용"],
};

function requiredLabel(key: TextKey, value: ReferralPayload) {
  const other = otherFields[key];
  return other && value[other[0]].includes("기타") ? other[1] : requiredFields[key];
}

export function missingReferralFields(value: ReferralPayload): string[] {
  const missing: string[] = [];
  for (const key of Object.keys({ ...requiredFields, ...otherFields }) as TextKey[]) {
    const label = requiredLabel(key, value);
    if (label && !value[key].trim()) missing.push(label);
  }
  if (!value.consent) missing.push("서비스 이용 및 개인정보 수집·이용·제공 동의 확인");
  if (![value.request_academic, value.request_emotional, value.request_care, value.request_economic, value.request_misc].some(items => items.length)) {
    missing.push("교육지원청 지원 요청 사항 한 가지 이상 선택");
  }
  return missing;
}

export function emptyReferral(): ReferralPayload {
  return {
    establishment: "", department: "", department_head: "", office_phone: "", birth_date: "", gender: "",
    student_phone: "", guardian_phone: "", address: "", family_other: "", student_other: "", academic_other: "",
    emotional_other: "", care_other: "", economic_other: "", difficulty_other: "", school_service_detail: "",
    consenter: "", opinion: "", request_other: "", consent: false,
    benefits: [], family: [], student_status: [], academic: [], emotional: [], care: [], economic: [], school_services: [],
    request_academic: [], request_emotional: [], request_care: [], request_economic: [], request_misc: [],
  };
}

const LEVEL: Record<string, string> = { ELEMENTARY: "초등학교", MIDDLE: "중학교", HIGH: "고등학교", SPECIAL: "특수학교" };

/** 서버가 기록한 최초 전송 시각을 "2026. 12. 10." 형식(한국 시간)으로 바꾼다. */
const sentDate = (iso: string) => {
  const { y, m, d } = kst(iso);
  return Number.isNaN(m) ? null : `${y}. ${m}. ${d}.`;
};

const noop = () => () => {};
/** 오늘 날짜(한국 시간). 서버 렌더링 때는 null이라 브라우저에서 처음 그릴 때 채워진다. */
const useToday = () => useSyncExternalStore(noop, () => sentDate(new Date().toISOString()), () => null);

/** submittedAt: 이미 전송된 의뢰서를 열람할 때 하단 날짜로 찍는다. 작성 중에는 오늘 날짜를 보여 주고, 실제 날짜는 전송 시각으로 정해진다. */
export function ReferralSheet({ prefill, value, onChange, submittedAt }: {
  prefill: ReferralPrefill; value: ReferralPayload; onChange?: (value: ReferralPayload) => void; submittedAt?: string | null;
}) {
  const today = useToday();
  const update = <K extends keyof ReferralPayload>(key: K, next: ReferralPayload[K]) => onChange?.({ ...value, [key]: next });
  const paper = (text: string) => <span className={onChange ? s.printOnly : undefined}>{text}</span>;
  const text = (key: TextKey, label: string) => {
    const long = key === "opinion" || key === "school_service_detail";
    const required = !!requiredLabel(key, value);
    const props = { name: key, "aria-label": label, value: value[key], required, maxLength: long ? 2000 : 160, className: s.input };
    return <>{onChange && (long ? <textarea {...props} rows={3} onChange={e => update(key, e.target.value)} /> : <input {...props} pattern={required ? ".*\\S.*" : undefined} onChange={e => update(key, e.target.value)} />)}{paper(value[key])}</>;
  };
  /** 열람 전용 화면의 선택 표시: 선택한 항목은 채운 상자와 굵은 글씨로, 선택하지 않은 항목은 빈 상자와 흐린 글씨로 보여 준다. */
  const mark = (checked: boolean, item: string) => <span className={checked ? s.on : s.off}><span aria-hidden className={s.box}>{checked ? "✓" : ""}</span>{item}<span className="sr-only">{checked ? " (선택함)" : " (선택 안 함)"}</span></span>;
  const select = (key: "gender" | "establishment", label: string, items: string[]) => !onChange
    ? <div className={s.choices}>{items.map(item => <span key={item} className={s.choice}>{mark(value[key] === item, item)}</span>)}</div>
    : <><select aria-label={label} name={key} required value={value[key]} className={s.input} onChange={e => update(key, e.target.value)}><option value="">선택해 주세요</option>{items.map(item => <option key={item}>{item}</option>)}</select>{paper(items.map(item => (value[key] === item ? "☑ " : "□ ") + item).join("　"))}</>;
  const choices = (key: Group) => <div className={s.choices}>{options[key].map(item => {
    const checked = value[key].includes(item);
    if (!onChange) return <span key={item} className={s.choice}>{mark(checked, item)}</span>;
    return <label key={item} className={s.choice}><input type="checkbox" name={key} value={item} checked={checked} onChange={e => update(key, e.target.checked ? [...value[key], item] : value[key].filter(x => x !== item))} />{paper(checked ? "☑ " : "□ ")}{item}</label>;
  })}</div>;
  /** 구분 칸 + 항목 칸(체크 목록과 기타 내용). `lead`는 맨 앞의 묶음 제목 칸(rowSpan). */
  const group = (key: Group, title: string, span: number, other?: TextKey, lead?: ReactNode) =>
    <tr>{lead}<th scope="row" className={s.label}>{title}</th><td colSpan={span}>{choices(key)}{other && <div className={s.detail}>기타 내용: {text(other, `${title} 기타 내용`)}</div>}</td></tr>;
  const h = (title: string, extra: { rowSpan?: number; colSpan?: number } = {}) => <th scope="col" className={s.label} {...extra}>{title}</th>;
  const rowHead = (title: string, rowSpan: number) => <th scope="rowgroup" rowSpan={rowSpan} className={s.label}>{title}</th>;

  return <article className={s.sheet} aria-label="학생맞춤통합지원 연계 의뢰서">
    <p className={s.form}>[서식 6-5 학생맞춤통합지원 연계 의뢰서(예시), 학교 ⇨ 교육(지원)청]</p>
    <h2 className={s.title}>학생맞춤통합지원 연계 의뢰서<small>(학교→교육지원청)</small></h2>
    <div className={s.scroll}>
      <table className={s.table}>
        <caption className="sr-only">학교 정보</caption>
        <colgroup><col className={s.c1} /><col /><col className={s.c1} /><col /><col className={s.c1} /><col /></colgroup>
        <tbody>
          <tr>{h("학교명")}<td>{prefill.school_name}</td>{h("학교급")}<td>{LEVEL[prefill.school_level] ?? prefill.school_level}</td>{h("설립구분")}<td>{select("establishment", "설립구분", ["공립", "사립"])}</td></tr>
          <tr>{h("주무부서명")}<td>{text("department", "주무부서명")}</td>{h("주무부장 성명")}<td>{text("department_head", "주무부장 성명")}</td>{h("연락처(사무실)")}<td>{text("office_phone", "연락처(사무실)")}</td></tr>
        </tbody>
      </table>

      <table className={`${s.table} ${s.gap}`}>
        <caption className="sr-only">대상 학생 정보와 기본사항·어려움</caption>
        <colgroup><col className={s.c1} /><col className={s.c2} /><col /><col className={s.c3} /><col /><col className={s.c4} /><col /><col className={s.c5} /><col /></colgroup>
        <tbody>
          <tr>{h("성명(대상 학생)")}<td colSpan={2}>{prefill.student_name}</td>{h("학년/반")}<td>{prefill.grade}학년 {prefill.class_no}반</td>{h("생년월일")}<td>{text("birth_date", "생년월일")}</td>{h("성별")}<td>{select("gender", "성별", ["남", "여"])}</td></tr>
          <tr>{rowHead("연락처", 2)}{h("학생")}<td colSpan={3}>{text("student_phone", "학생 연락처")}</td>{h("주소", { rowSpan: 2 })}<td colSpan={3} rowSpan={2}>{text("address", "주소")}</td></tr>
          <tr>{h("보호자")}<td colSpan={3}>{text("guardian_phone", "보호자 연락처")}</td></tr>

          <tr>{rowHead("학생 기본사항", 4)}{h("구분")}<th scope="col" colSpan={7} className={s.label}>항목(해당 시 체크, 중복 체크 가능)</th></tr>
          {group("benefits", "기초수급 보장현황", 7)}{group("family", "가족현황", 7, "family_other")}{group("student_status", "학생현황", 7, "student_other")}

          <tr>{rowHead("학생 어려움", 6)}{h("구분")}<th scope="col" colSpan={7} className={s.label}>항목(해당 시 체크, 중복 체크 가능)</th></tr>
          {group("academic", "학업", 7, "academic_other")}{group("emotional", "심리·정서", 7, "emotional_other")}{group("care", "돌봄·안전·건강", 7, "care_other")}{group("economic", "경제·생활", 7, "economic_other")}
          <tr><th scope="row" className={s.label}>기타</th><td colSpan={7}>{text("difficulty_other", "학생 어려움 기타 내용")}</td></tr>

          <tr className={s.paragraph}><th scope="row" colSpan={2} className={s.label}>학교에서 지원한 서비스</th><td colSpan={7}>{choices("school_services")}<div className={s.detail}>(구체적 내용 기재: {onChange && <small className="print:hidden">지원 이력이 없으면 ‘지원 이력 없음’으로 입력해 주세요.</small>}{text("school_service_detail", "학교에서 지원한 서비스 구체적 내용")})</div></td></tr>
          <tr><th scope="row" colSpan={2} className={s.label}>서비스 이용, 개인정보 수집 이용 제공 동의</th><td colSpan={7}>서비스 이용, 개인정보 수집·이용 및 제공에 대한 동의를 받으셨습니까?<div>{!onChange ? <span className={s.choice}>{mark(value.consent, "예")}</span> : <label className={s.choice}><input type="checkbox" name="consent" checked={value.consent} required onChange={e => update("consent", e.target.checked)} />{paper(value.consent ? "☑ " : "□ ")}예</label>}(동의자 성명(관계): {text("consenter", "동의자 성명(관계)")}) <small>※ 동의서는 학교에서 보관</small></div></td></tr>
        </tbody>
      </table>

      <table className={`${s.table} ${s.gap}`}>
        <caption className="sr-only">의뢰 사유와 교육지원청 지원 요청 사항</caption>
        <colgroup><col className={s.c1} /><col className={s.c2} /><col /></colgroup>
        <tbody>
          <tr className={s.paragraph}><th scope="row" colSpan={2} className={s.label}>의뢰 사유 및 학교 의견</th><td><small>※ 학교 내 지원으로 해결이 어려운 복합적 위기에 있는 사안 의뢰</small>{text("opinion", "의뢰 사유 및 학교 의견")}</td></tr>
          <tr>{rowHead("교육지원청 지원 요청 사항", 6)}{h("영역")}<th scope="col" className={s.label}>항목(해당 시 체크, 중복 체크 가능 · 한 가지 이상 선택)</th></tr>
          {group("request_academic", "학업", 1)}{group("request_emotional", "심리·정서", 1)}{group("request_care", "돌봄·안전·건강", 1)}{group("request_economic", "경제·생활", 1)}{group("request_misc", "기타", 1, "request_other")}
        </tbody>
      </table>

      <div className={s.footer}>
        <p>위와 같이 학생맞춤통합지원 연계 의뢰서를 제출합니다.</p>
        <p>{(submittedAt && sentDate(submittedAt)) || today || "20　　 .　　 .　　 ."}</p>
        <strong>{prefill.school_name}장　　　 (직인 생략)</strong>
      </div>
    </div>
  </article>;
}
