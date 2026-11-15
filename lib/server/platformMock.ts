import { randomBytes } from "node:crypto";
import type { AdminAccount, IssuedAccount, School } from "@/lib/platform/types";

/**
 * 플랫폼 서버를 흉내 내는 메모리 저장소(개발용). 실제 서버로 바꾸면 이 파일과 app/api/platform만 교체한다.
 * 서버에는 학교가 `학교 이름-영문 학교 코드` 한 문자열로 저장돼 있다고 가정한다. 영문 코드에는 규칙이 없다.
 */
const SCHOOL_RECORDS = [
  "부산소프트웨어마이스터고등학교-bssmhigh",
  "부산컴퓨터과학고등학교-busancs",
  "동래중학교-dongnaemid",
  "해운대초등학교-HaeundaeEl",
  "부산과학고등학교-BusanSci",
  "사상중학교-sasang2",
  "금정고등학교-geumjeong-high",
  "대연초등학교-daeyeon",
];

/** 아이디는 클라우드 로그인 규칙(영문·숫자·`._-`, 3~64자, 소문자로 정규화)을 따라야 한다. */
const LOGIN_ID = /^[a-z0-9._-]{3,64}$/;
export const MAX_PER_SCHOOL = 99;

export class PlatformError extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(code);
  }
}

/** 영문 코드는 ASCII 문자만 쓴다(한글 학교 이름과 구분하는 기준). */
const ASCII_CODE = /^[\x21-\x7e]+$/;

/**
 * `학교 이름-영문 학교 코드`를 나눈다. 이름에도 코드에도 하이픈이 있을 수 있어서, 남는 뒤쪽이 전부
 * ASCII인 **가장 앞의** 하이픈에서 자른다. (예: `금정고등학교-geumjeong-high` → 이름 `금정고등학교`, 코드 `geumjeong-high`)
 * 이름도 영문이면 구분할 수 없으므로 서버가 이름과 코드를 따로 주는 편이 안전하다.
 */
export function parseSchool(record: string): { name: string; code: string } {
  for (let at = record.indexOf("-"); at !== -1; at = record.indexOf("-", at + 1)) {
    const code = record.slice(at + 1);
    if (at > 0 && ASCII_CODE.test(code)) return { name: record.slice(0, at), code };
  }
  throw new PlatformError(500, "INVALID_SCHOOL_RECORD");
}

/**
 * 영문 코드(소문자) + 2자리 숫자. 이미 발급된 번호의 최댓값 다음 번호를 쓰고(번호를 되살리지 않음),
 * 99를 넘으면 null. `taken`은 학교와 상관없이 발급된 모든 아이디라서, 대소문자만 다른 코드끼리도 겹치지 않는다.
 */
export function nextLoginId(code: string, taken: string[]): string | null {
  const prefix = code.toLowerCase();
  const used = taken
    .filter((id) => id.startsWith(prefix) && /^\d{2}$/.test(id.slice(prefix.length)))
    .map((id) => Number(id.slice(prefix.length)));
  const next = (used.length ? Math.max(...used) : 0) + 1;
  return next > MAX_PER_SCHOOL ? null : `${prefix}${String(next).padStart(2, "0")}`;
}

type State = { accounts: AdminAccount[] };

// Next 개발 서버의 HMR로 모듈이 다시 로드돼도 발급 내역이 사라지지 않게 globalThis에 둔다.
const globalState = globalThis as unknown as { __hmtPlatformMock?: State };

function state(): State {
  globalState.__hmtPlatformMock ??= {
    accounts: [
      account("busancs01", "부산컴퓨터과학고등학교", "busancs", "ACTIVE", "2026-10-02T01:10:00Z"),
      account("dongnaemid01", "동래중학교", "dongnaemid", "PENDING", "2026-11-10T05:30:00Z"),
      account("busansci01", "부산과학고등학교", "BusanSci", "ACTIVE", "2026-10-15T02:00:00Z"),
      account("busansci02", "부산과학고등학교", "BusanSci", "PENDING", "2026-11-12T03:20:00Z"),
    ],
  };
  return globalState.__hmtPlatformMock;
}

function account(
  login_id: string,
  name: string,
  code: string,
  status: AdminAccount["status"],
  issued_at: string,
): AdminAccount {
  return { login_id, school: { name, code }, status, issued_at };
}

/** 영문 코드로 학교를 찾는다(학교 관리자 화면의 학교 컨텍스트에 쓴다). */
export function findSchool(code: string): { name: string; code: string } | null {
  return SCHOOL_RECORDS.map(parseSchool).find((s) => s.code === code) ?? null;
}

export function listSchools(): School[] {
  const accounts = state().accounts;
  return SCHOOL_RECORDS.map(parseSchool).map(({ name, code }) => {
    return {
      name,
      code,
      issued: accounts.filter((a) => a.school.code === code).length,
      next_login_id: nextLoginId(code, accounts.map((a) => a.login_id)),
    };
  });
}

export function listAccounts(): AdminAccount[] {
  return [...state().accounts].sort((a, b) => b.issued_at.localeCompare(a.issued_at));
}

export function issueAccount(schoolCode: string): IssuedAccount {
  const school = SCHOOL_RECORDS.map(parseSchool).find((s) => s.code === schoolCode);
  if (!school) throw new PlatformError(404, "NOT_FOUND");

  const s = state();
  const loginId = nextLoginId(school.code, s.accounts.map((a) => a.login_id));
  if (loginId === null) throw new PlatformError(409, "SCHOOL_ADMIN_LIMIT_REACHED");
  if (!LOGIN_ID.test(loginId)) throw new PlatformError(422, "INVALID_SCHOOL_CODE");

  const issued_at = new Date().toISOString();
  s.accounts.push({ login_id: loginId, school: { name: school.name, code: school.code }, status: "PENDING", issued_at });
  return {
    login_id: loginId,
    school: { name: school.name, code: school.code },
    // 32바이트 → base64url 43자. 서버는 해시만 보관하는 것으로 가정하고 여기서는 보관하지 않는다.
    activation_code: randomBytes(32).toString("base64url"),
    issued_at,
  };
}
