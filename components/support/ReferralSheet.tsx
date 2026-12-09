"use client";

import type { ReactNode } from "react";
import type { ReferralPayload, ReferralPrefill } from "@/lib/api/referrals";
import s from "./ReferralSheet.module.css";

const options = {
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

function Row({ title, children, paragraph = false }: { title: string; children: ReactNode; paragraph?: boolean }) {
  return <div role="group" aria-label={title} className={paragraph ? `${s.row} ${s.paragraph}` : s.row}><div className={s.label}>{title}</div><div className={s.cell}>{children}</div></div>;
}

export function ReferralSheet({ prefill, value, onChange }: {
  prefill: ReferralPrefill; value: ReferralPayload; onChange?: (value: ReferralPayload) => void;
}) {
  const update = <K extends keyof ReferralPayload>(key: K, next: ReferralPayload[K]) => onChange?.({ ...value, [key]: next });
  const paper = (text: string) => <span className={onChange ? s.printOnly : undefined}>{text}</span>;
  const text = (key: TextKey, label: string) => {
    const long = key === "opinion" || key === "school_service_detail";
    const required = !!requiredLabel(key, value);
    const props = { name: key, "aria-label": label, value: value[key], required, maxLength: long ? 2000 : 160, className: s.input };
    return <>{onChange && (long ? <textarea {...props} rows={3} onChange={e => update(key, e.target.value)} /> : <input {...props} pattern={required ? ".*\\S.*" : undefined} onChange={e => update(key, e.target.value)} />)}{paper(value[key])}</>;
  };
  const select = (key: "gender" | "establishment", label: string, items: string[]) => <>{onChange && <select aria-label={label} name={key} required value={value[key]} className={s.input} onChange={e => update(key, e.target.value)}><option value="">선택해 주세요</option>{items.map(item => <option key={item}>{item}</option>)}</select>}{paper(items.map(item => (value[key] === item ? "☑ " : "□ ") + item).join("　"))}</>;
  const choices = (key: Group) => <div className={s.choices}>{options[key].map(item => {
    const checked = value[key].includes(item);
    return <label key={item} className={s.choice}>{onChange && <input type="checkbox" name={key} value={item} checked={checked} onChange={e => update(key, e.target.checked ? [...value[key], item] : value[key].filter(x => x !== item))} />}{paper(checked ? "☑ " : "□ ")}{item}</label>;
  })}</div>;
  const group = (key: Group, title: string, other?: TextKey) => <Row title={title}>{choices(key)}{other && <div className={s.detail}>기타 내용: {text(other, `${title} 기타 내용`)}</div>}</Row>;
  return <article className={s.sheet} aria-label="학생맞춤통합지원 연계 의뢰서">
    <header><p>서식 6-5 · 학교 ⇒ 교육(지원)청</p><h2>학생맞춤통합지원 연계 의뢰서</h2><p>학교 → 교육지원청</p></header>
    <section aria-label="학교 정보" className={s.meta}>
      <Row title="학교명">{prefill.school_name}</Row><Row title="학교급">{({ ELEMENTARY: "초등학교", MIDDLE: "중학교", HIGH: "고등학교", SPECIAL: "특수학교" } as Record<string, string>)[prefill.school_level] ?? prefill.school_level}</Row><Row title="설립구분">{select("establishment", "설립구분", ["공립", "사립"])}</Row>
      <Row title="주무부서명">{text("department", "주무부서명")}</Row><Row title="주무부장 성명">{text("department_head", "주무부장 성명")}</Row><Row title="연락처(사무실)">{text("office_phone", "연락처(사무실)")}</Row>
    </section>
    <section aria-label="대상 학생 정보" className={s.meta}>
      <Row title="성명(대상 학생)">{prefill.student_name}</Row><Row title="학년/반">{prefill.grade}학년 {prefill.class_no}반</Row><Row title="생년월일">{text("birth_date", "생년월일")}</Row>
      <Row title="성별">{select("gender", "성별", ["남", "여"])}</Row><Row title="학생 연락처">{text("student_phone", "학생 연락처")}</Row><Row title="보호자 연락처">{text("guardian_phone", "보호자 연락처")}</Row>
    </section>
    <Row title="주소">{text("address", "주소")}</Row>
    <h3>학생 기본사항 <small>해당 시 체크, 중복 체크 가능</small></h3>
    {group("benefits", "기초수급 보장현황")}{group("family", "가족현황", "family_other")}{group("student_status", "학생현황", "student_other")}
    <h3>학생 어려움 <small>해당 시 체크, 중복 체크 가능</small></h3>
    {group("academic", "학업", "academic_other")}{group("emotional", "심리·정서", "emotional_other")}{group("care", "돌봄·안전·건강", "care_other")}{group("economic", "경제·생활", "economic_other")}
    <Row title="기타">{text("difficulty_other", "학생 어려움 기타 내용")}</Row>
    <Row paragraph title="학교에서 지원한 서비스">{choices("school_services")}<div className={s.detail}>구체적 내용: {onChange && <small className="print:hidden">지원 이력이 없으면 ‘지원 이력 없음’으로 입력해 주세요.</small>}{text("school_service_detail", "학교에서 지원한 서비스 구체적 내용")}</div></Row>
    <Row title="서비스 이용, 개인정보 수집·이용 및 제공 동의">서비스 이용, 개인정보 수집·이용 및 제공에 대한 동의를 받으셨습니까?<div><label className={s.choice}>{onChange && <input type="checkbox" name="consent" checked={value.consent} required onChange={e => update("consent", e.target.checked)} />}{paper(value.consent ? "☑ " : "□ ")}예</label>　동의자 성명(관계): {text("consenter", "동의자 성명(관계)")}</div><small>※ 동의서는 학교에서 보관</small></Row>
    <Row paragraph title="의뢰 사유 및 학교 의견"><small>※ 학교 내 지원으로 해결이 어려운 복합적 위기에 있는 사안 의뢰</small>{text("opinion", "의뢰 사유 및 학교 의견")}</Row>
    <h3>교육지원청 지원 요청 사항 <small>한 가지 이상 선택, 중복 체크 가능</small></h3>
    {group("request_academic", "학업")}{group("request_emotional", "심리·정서")}{group("request_care", "돌봄·안전·건강")}{group("request_economic", "경제·생활")}{group("request_misc", "기타", "request_other")}
    <footer><p>위와 같이 학생맞춤통합지원 연계 의뢰서를 제출합니다.</p><p>20　　 .　　 .　　 .</p><strong>{prefill.school_name}장　 (직인 생략)</strong></footer>
  </article>;
}
