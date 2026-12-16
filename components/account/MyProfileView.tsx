"use client";

import { useEffect, useState } from "react";
import { ChangePasswordCard } from "./ChangePasswordCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { LoadingBlock } from "@/components/ui/Skeleton";
import { loadAccess } from "@/lib/api/access";
import { describeError, type DescribedError } from "@/lib/api/errors";
import { getMe } from "@/lib/api/endpoints";
import { DUTY_LABEL, SCHOOL_ROLE_LABEL } from "@/lib/api/labels";
import type { DutyCode, Me } from "@/lib/api/types";

/**
 * 이름·이메일·학교 이름은 아직 이 정보를 주는 API가 없어서(`GET /api/me`에는 없다) 더미 값이다.
 * API가 생기면 이 상수만 걷어내고 응답 값으로 바꾼다.
 */
const DUMMY = { name: "홍길동", email: "hong@example.com", schoolName: "부산학맞통고등학교" } as const;

type State = { status: "loading" } | { status: "error"; error: DescribedError } | { status: "ready"; me: Me; role: string | null; educationAdmin: boolean };

export function MyProfileView() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([getMe(controller.signal), loadAccess()])
      .then(([me, access]) => {
        if (controller.signal.aborted) return;
        setState({ status: "ready", me, role: access.role ? SCHOOL_ROLE_LABEL[access.role] : null, educationAdmin: access.educationAdmin });
      })
      .catch((e) => {
        if (!controller.signal.aborted) setState({ status: "error", error: describeError(e) });
      });
    return () => controller.abort();
  }, [attempt]);

  return (
    <>
      <PageHeader title="내 정보" description="내 계정의 기본 정보예요." />
      {state.status === "loading" ? <LoadingBlock label="내 정보를 불러오는 중이에요" variant="form" /> : null}
      {state.status === "error" ? (
        <div className="space-y-3">
          <Notice tone="error" title={state.error.title}>{state.error.message}</Notice>
          <Button onClick={() => { setState({ status: "loading" }); setAttempt((n) => n + 1); }}>다시 시도</Button>
        </div>
      ) : null}
      {state.status === "ready" ? <Profile me={state.me} role={state.role} educationAdmin={state.educationAdmin} /> : null}
    </>
  );
}

function Profile({ me, role, educationAdmin }: { me: Me; role: string | null; educationAdmin: boolean }) {
  const duties = (me.duty_codes ?? []).map((c) => DUTY_LABEL[c as DutyCode] ?? c);
  const homeroom = me.grade && me.class_no ? `${me.grade}학년 ${me.class_no}반` : null;
  return (
    <div className="space-y-3">
      <Card>
        <CardHeader title="기본 정보" />
        <dl className="divide-y divide-line-soft">
          <Row label="이름" value={DUMMY.name} dummy />
          <Row label="이메일" value={DUMMY.email} dummy />
          <Row label="학교" value={DUMMY.schoolName} dummy />
          <Row label="아이디" value={me.login_id} />
        </dl>
      </Card>
      <Card>
        <CardHeader title="업무" />
        <dl className="divide-y divide-line-soft">
          <Row label="역할" value={educationAdmin ? "교육청 담당" : role ?? "확인할 수 없어요"} />
          <Row label="담당 업무" value={duties.length ? <span className="flex flex-wrap gap-1.5">{duties.map((d) => <Badge key={d}>{d}</Badge>)}</span> : "없음"} />
          <Row label="담당 학급" value={homeroom ?? "없음"} />
        </dl>
      </Card>
      <ChangePasswordCard />
      <p className="px-1 text-xs text-muted">‘임시 값’으로 표시된 항목은 서버에서 아직 받아오지 않는 예시 값이에요.</p>
    </div>
  );
}

function Row({ label, value, dummy = false }: { label: string; value: React.ReactNode; dummy?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
      <dt className="w-24 shrink-0 text-sm text-muted">{label}</dt>
      <dd className="min-w-0 flex-1 break-words text-sm font-medium text-ink">{value}</dd>
      {dummy ? <span className="rounded-full bg-canvas px-2 py-0.5 text-[11px] font-semibold text-muted">임시 값</span> : null}
    </div>
  );
}
