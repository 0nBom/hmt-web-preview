# 학맞통 API 경로 정리

기준 파일: 클라우드 OpenAPI (3) · 로컬 OpenAPI. '웹 사용'은 이 저장소 코드에서 실제 화면이 부르는지 기준이에요.

- ✅ 웹 화면에서 사용  - ➖ 웹에서 안 씀(앱 전용·미구현)  - ⚠️ 코드(래퍼)만 있고 화면은 없음

**합계 128개** — ✅ 56 · ⚠️ 6 · ➖ 66

## 1. 인증·세션

| 메서드 | 경로 | 쓰는 경우 | 권한 | 웹 사용 |
|---|---|---|---|---|
| GET | `/health/live` | 프로세스 상태 확인. | 공개(로그인 전) | ➖ |
| GET | `/api/auth/bootstrap` | CSRF 흐름 초기화. | 공개(로그인 전) | ✅ |
| POST | `/api/auth/login` | 아이디·비밀번호 1차 인증. | 공개(로그인 전) | ✅ |
| POST | `/api/auth/signup` | 직접 가입 종료. | 공개(로그인 전) | ➖ |
| POST | `/api/devices/registration-code` | 등록 QR 코드 재발급. | 로그인 세션(ACTIVE 이상) | ➖ |
| POST | `/api/auth/recovery/password` | 복구용 비밀번호 설정. | 공개(로그인 전) | ➖ |
| POST | `/api/auth/passkey/options` | 패스키 2차 인증 옵션 발급. | 공개(로그인 전) | ✅ |
| POST | `/api/auth/passkey/verify` | 패스키 검증 및 세션 활성화. | 공개(로그인 전) | ✅ |
| POST | `/api/auth/activation/options` | 계정 활성화용 패스키 등록 옵션. | 공개(로그인 전) | ➖ |
| POST | `/api/auth/activation/issued/options` | 발급 계정 활성화 시작. | 공개(로그인 전) | ✅ |
| POST | `/api/auth/activation/verify` | 최초 패스키 등록 및 활성화 완료. | 공개(로그인 전) | ✅ |
| GET | `/api/auth/session` | 현재 세션 상태 조회. | 1차 인증 세션 이상 | ✅ |
| GET | `/api/me` | 내 계정·소속·권한 조회. | 로그인 세션(ACTIVE 이상) | ✅ |
| POST | `/api/auth/logout` | 현재 세션 로그아웃. | 공개(로그인 전) | ✅ |
| POST | `/api/auth/logout-all` | 모든 세션 로그아웃. | 로그인 세션(ACTIVE 이상) | ➖ |
| GET | `/api/me/staff-access` | 내 역할·개별 권한 조회 | 로그인 세션(ACTIVE) | ➖ |
| POST | `/api/me/duty-requests` | 직무 여러 개 신청. | 로그인 세션(ACTIVE) | ➖ |

## 2. 앱 기기·패스키·푸시

| 메서드 | 경로 | 쓰는 경우 | 권한 | 웹 사용 |
|---|---|---|---|---|
| GET | `/api/devices/app` | 내 등록 앱 기기 조회. | 로그인 세션 + 앱 기기/패스키 | ➖ |
| POST | `/api/devices/app/registration/options` | 앱 기기 등록 챌린지. | 로그인 세션 + 앱 기기/패스키 | ➖ |
| POST | `/api/devices/app/registration/verify` | 앱 기기 키 등록. | 로그인 세션 + 앱 기기/패스키 | ➖ |
| POST | `/api/devices/app/authentication/options` | 등록 기기 로그인 챌린지. | 로그인 세션 + 앱 기기/패스키 | ➖ |
| POST | `/api/devices/app/authentication/verify` | 등록 기기 서명 확인 및 세션 활성화. | 로그인 세션 + 앱 기기/패스키 | ➖ |
| GET | `/api/security/passkeys` | 내 등록 패스키 목록. | 로그인 세션 + 앱 기기/패스키 | ➖ |
| POST | `/api/security/actions/options` | 민감 작업 재인증 옵션 발급. | 로그인 세션 + 앱 기기/패스키 | ➖ |
| POST | `/api/security/actions/verify` | 민감 작업 재인증 및 실행. | 로그인 세션 + 앱 기기/패스키 | ➖ |
| POST | `/api/security/passkeys/verify` | 추가 패스키 등록 완료. | 로그인 세션 + 앱 기기/패스키 | ➖ |
| GET | `/api/me/push-subscription` | 내 앱 알림 수신 등록 상태. | 로그인 세션 + 앱 기기/패스키 | ➖ |
| PUT | `/api/me/push-subscription` | 설정된 Expo/FCM 방식에 맞는 본인 앱 토큰을 등록·교체합니다. | 로그인 세션 + 앱 기기/패스키 | ➖ |
| DELETE | `/api/me/push-subscription` | 앱 알림 수신 토큰을 삭제합니다. | 로그인 세션 + 앱 기기/패스키 | ➖ |
| GET | `/api/me/meeting-convocations` | 현재 참석자로 지정된 본인 소집만 시작 시각 순으로 조회. | 로그인 세션 + 앱 기기/패스키 | ➖ |
| GET | `/api/me/meeting-convocations/{convocation_id}` | 내가 참석자인 소집 한 건 조회 | 로그인 세션 + 앱 기기/패스키 | ➖ |

## 3. 보안 관리자(SECURITY_ADMIN)

| 메서드 | 경로 | 쓰는 경우 | 권한 | 웹 사용 |
|---|---|---|---|---|
| GET | `/api/admin/requests` | 관리자 승인 대기 목록. | SECURITY_ADMIN + 패스키 2개 이상 | ➖ |
| GET | `/api/admin/catalog` | 권한·배정 관리 대상 조회. | SECURITY_ADMIN + 패스키 2개 이상 | ➖ |

## 4. 교육청 담당 (education-admin)

| 메서드 | 경로 | 쓰는 경우 | 권한 | 웹 사용 |
|---|---|---|---|---|
| GET | `/api/education-admin/schools` | 관할 학교 목록. | 교육청 담당(운영팀이 지정한 관할 학교만) | ✅ |
| GET | `/api/education-admin/overview` | 교육청 대시보드 요약. | 교육청 담당(운영팀이 지정한 관할 학교만) | ✅ |
| GET | `/api/education-admin/schools/{school_id}/admins` | 학교 관리자 발급 계정 목록. | 교육청 담당(운영팀이 지정한 관할 학교만) | ✅ |
| POST | `/api/education-admin/schools/{school_id}/admins` | 학교 관리자 계정 발급. | 교육청 담당(운영팀이 지정한 관할 학교만) | ✅ |
| GET | `/api/education-admin/schools/{school_id}/admins/{user_id}` | 학교 관리자 계정 상세. | 교육청 담당(운영팀이 지정한 관할 학교만) | ➖ |
| GET | `/api/education-admin/schools/{school_id}/history` | 교육청 학교 관리자 발급 이력. | 교육청 담당(운영팀이 지정한 관할 학교만) | ➖ |
| POST | `/api/education-admin/schools/{school_id}/admins/{user_id}/activation-code` | 학교 관리자 활성화 코드 재발급. | 교육청 담당(운영팀이 지정한 관할 학교만) | ✅ |
| POST | `/api/education-admin/schools/{school_id}/admins/{user_id}/suspend` | 학교 관리자 계정 정지. | 교육청 담당(운영팀이 지정한 관할 학교만) | ✅ |
| POST | `/api/education-admin/schools/{school_id}/admins/{user_id}/resume` | 학교 관리자 계정 사용 재개. | 교육청 담당(운영팀이 지정한 관할 학교만) | ✅ |
| GET | `/api/education-admin/observations/stats` | 관할 학교 전체의 익명 관찰 통계 | 교육청 담당(운영팀이 지정한 관할 학교만) | ➖ |

## 5. 학교 관리자 (school-admin)

| 메서드 | 경로 | 쓰는 경우 | 권한 | 웹 사용 |
|---|---|---|---|---|
| GET | `/api/school-admin/duties` | 직무 목록 조회. | 학교 관리자(같은 학교만) | ✅ |
| GET | `/api/school-admin/network-ranges` | 교내망 IP 조회. | 학교 관리자(같은 학교만) | ➖ |
| PUT | `/api/school-admin/network-ranges` | 교내망 IP 교체. | 학교 관리자(같은 학교만) | ➖ |
| GET | `/api/school-admin/crisis-routes` | 위기 알림 대상 조회. | 학교 관리자(같은 학교만) | ➖ |
| PUT | `/api/school-admin/crisis-routes/{crisis_code}` | 위기 알림 대상 변경. | 학교 관리자(같은 학교만) | ➖ |
| GET | `/api/school-admin/overview` | 학교 대시보드 요약. | 학교 관리자(같은 학교만) | ✅ |
| GET | `/api/school-admin/accounts` | 발급 계정 목록. | 학교 관리자(같은 학교만) | ✅ |
| POST | `/api/school-admin/accounts` | 교직원 계정 발급. | 학교 관리자(같은 학교만) | ⚠️ |
| GET | `/api/school-admin/accounts/history` | 교직원 계정 발급 이력. | 학교 관리자(같은 학교만) | ➖ |
| GET | `/api/school-admin/accounts/{user_id}` | 교직원 발급 계정 상세. | 학교 관리자(같은 학교만) | ➖ |
| GET | `/api/school-admin/accounts/{user_id}/student-list-scope` | 교직원 학생 목록 조회 범위. | 학교 관리자(같은 학교만) | ➖ |
| PUT | `/api/school-admin/accounts/{user_id}/student-list-scope` | 교직원 학생 목록 조회 범위 저장. | 학교 관리자(같은 학교만) | ➖ |
| POST | `/api/school-admin/accounts/{user_id}/suspend` | 교직원 발급 계정 정지. | 학교 관리자(같은 학교만) | ✅ |
| POST | `/api/school-admin/accounts/{user_id}/resume` | 교직원 발급 계정 사용 재개. | 학교 관리자(같은 학교만) | ✅ |
| POST | `/api/school-admin/accounts/{user_id}/activation-code` | 활성화 코드 재발급. | 학교 관리자(같은 학교만) | ✅ |
| GET | `/api/school-admin/staff-roster` | 명단 업로드 상태 조회. | 학교 관리자(같은 학교만) | ➖ |
| PUT | `/api/school-admin/staff-roster` | 교직원 Excel 명단 교체. | 학교 관리자(같은 학교만) | ➖ |
| GET | `/api/school-admin/staff-roster/sample` | 교직원 명단 대조용 XLSX 양식 받기 | 학교 관리자(같은 학교만) | ➖ |
| GET | `/api/school-admin/duty-requests` | 직무 신청 목록 조회. | 학교 관리자(같은 학교만) | ➖ |
| POST | `/api/school-admin/duty-requests/{request_id}/approve` | 직무 승인. | 학교 관리자(같은 학교만) | ➖ |
| POST | `/api/school-admin/duty-requests/{request_id}/reject` | 직무 반려. | 학교 관리자(같은 학교만) | ➖ |
| GET | `/api/school-admin/devices` | 교직원 기기 목록. | 학교 관리자(같은 학교만) | ➖ |
| GET | `/api/school-admin/history` | 학교 변경 이력 조회. | 학교 관리자(같은 학교만) | ➖ |
| GET | `/api/school-admin/signups` | 가입 승인 대기 목록. | 학교 관리자(같은 학교만) | ➖ |
| POST | `/api/school-admin/signups/{user_id}/approve` | 가입 승인. | 학교 관리자(같은 학교만) | ➖ |
| POST | `/api/school-admin/signups/{user_id}/reject` | 가입 반려. | 학교 관리자(같은 학교만) | ➖ |
| POST | `/api/school-admin/devices/{user_id}/reset` | 기기 해제. | 학교 관리자(같은 학교만) | ➖ |
| GET | `/api/school-admin/staff-permissions` | 교직원 업무 권한 목록 | 학교 관리자(같은 학교만) | ✅ |
| GET | `/api/school-admin/staff-roles` | 학교별 역할 목록 | 학교 관리자(같은 학교만) | ✅ |
| POST | `/api/school-admin/staff-roles` | 학교별 역할 만들기 | 학교 관리자(같은 학교만) | ✅ |
| PUT | `/api/school-admin/staff-roles/{role_id}` | 학교별 역할 수정·비활성화 | 학교 관리자(같은 학교만) | ✅ |
| GET | `/api/school-admin/accounts/{user_id}/staff-access` | 교직원의 역할·개별 권한 조회 | 학교 관리자(같은 학교만) | ✅ |
| PUT | `/api/school-admin/accounts/{user_id}/staff-access` | 교직원의 역할·개별 권한 변경 | 학교 관리자(같은 학교만) | ✅ |
| POST | `/api/school-admin/staff-imports/preview` | 교직원 XLSX 미리보기(계정은 만들지 않음) | 학교 관리자(같은 학교만) | ✅ |
| GET | `/api/school-admin/staff-imports/sample` | 교직원 발급용 XLSX 양식 받기 | 학교 관리자(같은 학교만) | ✅ |
| POST | `/api/school-admin/accounts/provision` | 명단 없이 교직원 한 명 발급 | 학교 관리자(같은 학교만) | ✅ |
| POST | `/api/school-admin/accounts/batch` | 선택한 교직원 계정 일괄 발급 | 학교 관리자(같은 학교만) | ✅ |
| GET | `/api/school-admin/observations/stats` | 학교 관찰 통계(기간·영역·학년별 건수, 감지 학생 수) | 학교 관리자(같은 학교만) | ✅ |

## 6. 사례회의 — 학교 관리자

| 메서드 | 경로 | 쓰는 경우 | 권한 | 웹 사용 |
|---|---|---|---|---|
| GET | `/api/school-admin/meeting-policy` | meeting.read 권한으로 세션 소속 학교 정책을 조회한다. | 학교 관리자(같은 학교만) · meeting.read 이상 | ✅ |
| PUT | `/api/school-admin/meeting-policy` | 학교 관리자만 현재 version으로 학년도 시작 월·일, 졸업 기준 월·일, 학교 워터마크를 설정한다. | 학교 관리자(같은 학교만) | ✅ |
| GET | `/api/school-admin/meeting-permissions` | 학교 관리자만 소속 학교의 명시적 회의 권한 위임 목록을 조회한다. | 학교 관리자(같은 학교만) | ✅ |
| PUT | `/api/school-admin/meeting-permissions/{user_id}` | 학교 관리자만 같은 학교 계정의 권한 목록을 전체 교체한다. | 학교 관리자(같은 학교만) | ✅ |
| GET | `/api/school-admin/meeting-candidates` | 학교 관리자가 현재 학적별 감지 사유와 기존 회의를 확인한다. | 학교 관리자(같은 학교만) | ✅ |

## 7. 학생·관찰·위기 알림

| 메서드 | 경로 | 쓰는 경우 | 권한 | 웹 사용 |
|---|---|---|---|---|
| GET | `/api/students` | 조회 가능한 학생 목록. | 교사 — 목록 권한 범위(담당 학급·개별 배정) | ✅ |
| GET | `/api/students/{student_id}` | 담당 학생 지원 기록 조회. | 교사 — 목록 권한 범위(담당 학급·개별 배정) | ⚠️ |
| POST | `/api/students/{student_id}` | 담당 학생 지원 기록 수정. | 교사 — 목록 권한 범위(담당 학급·개별 배정) | ⚠️ |
| GET | `/api/me/crisis-alerts/unread-count` | 현재 수신 권한이 있는 미확인 위기 알림 개수를 반환합니다. | 수신자로 지정된 본인(현재 직무·범위 충족) | ➖ |
| GET | `/api/me/crisis-contact` | 위기 연락처 등록 상태. | 수신자로 지정된 본인(현재 직무·범위 충족) | ➖ |
| PUT | `/api/me/crisis-contact` | 위기 연락처 저장. | 수신자로 지정된 본인(현재 직무·범위 충족) | ➖ |
| DELETE | `/api/me/crisis-contact` | 위기 연락처 삭제. | 수신자로 지정된 본인(현재 직무·범위 충족) | ➖ |
| POST | `/api/me/crisis-alerts` | 위기 알림 생성. | 로그인 교직원(같은 학교 학생) | ✅ |
| GET | `/api/me/crisis-alerts` | 내 위기 알림 목록. | 수신자로 지정된 본인(현재 직무·범위 충족) | ⚠️ |
| POST | `/api/me/crisis-alerts/{alert_id}/ack` | 위기 알림 확인. | 수신자로 지정된 본인 | ⚠️ |
| GET | `/api/observation-form` | 관찰 입력 양식(영역·항목·강점·강도·장소 목록) | 로그인 교직원 | ✅ |
| GET | `/api/students/{student_id}/observations` | 같은 학교의 승인·유효한 상담 직무, 해당 학년·반 담임 또는 기존 개별 학생 배정으로 열람한다. | 상담 직무·해당 학년/반 담임·개별 배정 | ➖ |
| GET | `/api/observations/{observation_id}` | 학생별 관찰기록 목록과 같은 기록 열람 모듈로 판정한다. | 상담 직무·해당 학년/반 담임·개별 배정 | ➖ |
| POST | `/api/observations` | 학생 관찰 기록 한 건 저장 | 로그인 교직원 | ✅ |
| PATCH | `/api/observations/{observation_id}/critical` | 관찰 기록에 '중요' 표시 켜기·끄기 | 로그인 교직원 | ➖ |

## 8. 사례회의 — 교사·참석자

| 메서드 | 경로 | 쓰는 경우 | 권한 | 웹 사용 |
|---|---|---|---|---|
| POST | `/api/meetings` | meeting.generate 권한과 UUID Idempotency-Key가 필요하다. | meeting.generate/write/export 중 해당 권한(원작성자) | ⚠️ |
| GET | `/api/meetings` | meeting.read 권한이 필요하다. | meeting.read | ✅ |
| POST | `/api/meetings/from-detection` | 현재 학교 관리자가 열람 가능한 근거와 유효 학적으로 초안을 생성한다. | 학교 관리자 또는 meeting.write 작성자 | ✅ |
| GET | `/api/meetings/{meeting_id}` | meeting.read 권한이 필요하다. | meeting.read | ✅ |
| PATCH | `/api/meetings/{meeting_id}` | meeting.write 권한을 가진 원작성자만 DRAFT 자료를 편집한다. | meeting.write 원작성자 | ✅ |
| POST | `/api/meetings/{meeting_id}/material` | meeting.generate 권한을 가진 원작성자만 DRAFT 자료를 갱신한다. | meeting.generate/write/export 중 해당 권한(원작성자) | ✅ |
| POST | `/api/meetings/{meeting_id}/finalize` | meeting.write 권한을 가진 원작성자가 DRAFT를 FINALIZED로 전환한다. | meeting.generate/write/export 중 해당 권한(원작성자) | ✅ |
| POST | `/api/meetings/{meeting_id}/photos` | 원작성자의 DRAFT에만 meeting.write와 meeting.include_sensitive 권한으로 첨부한다. | meeting.generate/write/export 중 해당 권한(원작성자) | ✅ |
| POST | `/api/meetings/{meeting_id}/exports` | meeting.export 권한과 현재 version이 필요하다. | meeting.generate/write/export 중 해당 권한(원작성자) | ✅ |
| GET | `/api/meetings/{meeting_id}/exports` | meeting.read 권한으로 최근 PDF/PRINT 발급 이력 최대 100건을 조회한다. | meeting.read | ✅ |
| GET | `/api/meeting-participant-candidates` | 같은 학교의 활성 계정 중 기존 회의 열람 권한이 있는 참석 후보. | 학교 관리자 또는 meeting.write 작성자 | ✅ |
| GET | `/api/meetings/{meeting_id}/convocation` | 회의 소집 정보 조회(일시·장소·참석자) | 학교 관리자 또는 meeting.write 작성자 | ✅ |
| PUT | `/api/meetings/{meeting_id}/convocation` | 일정·참석자를 저장하고 소집/변경 알림을 같은 트랜잭션에 등록. | 학교 관리자 또는 meeting.write 작성자 | ✅ |
| POST | `/api/meetings/{meeting_id}/convocation/cancel` | 소집을 취소하고 기존 참석자에게 취소 안내. | 학교 관리자 또는 meeting.write 작성자 | ✅ |
| GET | `/api/me/meeting-notifications` | 본인 소집·변경·철회·취소 알림을 최신순 50건 조회. | 본인(참석자) — 현재 권한 재검사 | ➖ |
| GET | `/api/me/meeting-notifications/unread-count` | 읽지 않은 소집·변경·취소 알림 개수 | 본인(참석자) — 현재 권한 재검사 | ➖ |
| POST | `/api/me/meeting-notifications/{notification_id}/ack` | 본인 알림만 확인 처리. | 본인(참석자) — 현재 권한 재검사 | ➖ |
| GET | `/api/me/meeting-review-signals` | 동일 관찰 누적으로 생성된 소집 검토 알림. | 본인(참석자) — 현재 권한 재검사 | ➖ |
| GET | `/api/me/meeting-review-signals/unread-count` | 읽지 않은 소집 검토 알림 개수 | 본인(참석자) — 현재 권한 재검사 | ➖ |
| POST | `/api/me/meeting-review-signals/{notification_id}/ack` | 소집 검토 알림 확인 처리 | 본인(참석자) — 현재 권한 재검사 | ➖ |

## 9. 학적(명렬표·전입출)

| 메서드 | 경로 | 쓰는 경우 | 권한 | 웹 사용 |
|---|---|---|---|---|
| POST | `/api/lifecycle/transfers` | 전입·전출 확정 | 학교 관리자 | ➖ |
| POST | `/api/lifecycle/roster` | 현재 학교 관리자가 명렬표를 확정한다. | 학교 관리자 | ✅ |
| POST | `/api/lifecycle/events` | 학적 이벤트(휴학·복학·졸업 등) 기록 | 학교 관리자 | ➖ |

## 10. 로컬 명렬표 서버(별도 서버)

| 메서드 | 경로 | 쓰는 경우 | 권한 | 웹 사용 |
|---|---|---|---|---|
| POST | `/api/roster/imports/preview` | PDF 또는 XLSX를 첨부합니다. | 없음(security: [] — 인증 미정의) | ➖ |
| POST | `/api/roster/imports/commit` | 미리보기와 동일한 학교 코드·학년도·파일 및 review_id를 전송합니다. | 없음(security: [] — 인증 미정의) | ➖ |
| GET | `/api/roster/students` | 학교와 학년도를 지정합니다. | 없음(security: [] — 인증 미정의) | ➖ |
| GET | `/api/roster/students/{grade}/{classroom}/{number}` | 학교·학년도·학년·반·번호에 해당하는 학생을 조회합니다. | 없음(security: [] — 인증 미정의) | ➖ |
