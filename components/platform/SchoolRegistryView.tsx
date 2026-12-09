"use client";

import Link from "next/link";
import { useState } from "react";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { ToastOnChange } from "@/components/ui/ToastOnChange";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { SchoolEmblem } from "@/components/ui/SchoolEmblem";
import { useSchoolRegistry } from "@/hooks/useSchoolRegistry";
import type { NeisSchool } from "@/lib/api/types";
import { LoadingBlock } from "@/components/ui/Skeleton";

const LEVEL: Record<string, string> = { ELEMENTARY: "초등학교", MIDDLE: "중학교", HIGH: "고등학교" };

export function SchoolRegistryView() {
  const s = useSchoolRegistry();
  const [name, setName] = useState("");
  return (
    <>
      <PageHeader title="학교 추가" description="담당 시도교육청의 학교를 NEIS에서 찾아 추가해요. 추가한 학교는 학교 관리자 계정 화면에서 바로 관리자를 발급할 수 있어요." />
      {s.status === "loading" ? <LoadingBlock label="불러오는 중이에요" variant="list" /> : null}
      {s.status === "error" && s.loadError ? (
        <div className="space-y-3">
          <Notice tone="error" title={s.loadError.title}>{s.loadError.message}</Notice>
          <Button onClick={s.reload}>다시 시도</Button>
        </div>
      ) : null}
      {s.status === "ready" && s.officeCode === null ? (
        <Notice tone="warn" title="담당 시도교육청이 배정되지 않았어요">학교를 검색하고 추가하려면 시도교육청 배정이 필요해요. 플랫폼 관리자에게 문의해 주세요. 지금 배정된 학교는 학교 관리자 계정 화면에서 볼 수 있어요.</Notice>
      ) : null}
      {s.status === "ready" && s.officeCode !== null ? (
        <div className="space-y-4">
          {s.schools.length === 0 && !s.added ? (
            <Notice tone="info" title="관할 학교가 아직 없어요">아래에서 학교를 찾아 추가하면 그 학교가 관할 학교가 돼요. 학교를 추가해야 학교 관리자 계정을 발급할 수 있어요.</Notice>
          ) : null}
          <Card>
            <CardHeader title="NEIS에서 학교 찾기" aside={`교육청 코드 ${s.officeCode}`} />
            <form
              className="flex gap-2 px-4 pb-4"
              onSubmit={(e) => { e.preventDefault(); void s.search(name); }}
            >
              <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-line px-3 focus-within:outline-2 focus-within:outline-brand">
                <Search aria-hidden className="size-4 shrink-0 text-muted" />
                <input value={name} maxLength={50} onChange={(e) => setName(e.target.value)} placeholder="학교 이름 (2자 이상)" aria-label="학교 이름" className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-placeholder" />
              </label>
              <Button type="submit" variant="primary" disabled={s.searching}>{s.searching ? "찾는 중…" : "검색"}</Button>
            </form>
          </Card>

          {s.needsReauth ? (
            <Notice tone="warn" title="패스키로 다시 확인해 주세요">
              <span className="block">학교 추가는 중요한 작업이라 최근 2분 안에 본인 확인이 필요해요. 확인하면 멈춘 추가를 이어서 해요.</span>
              <Button size="sm" className="mt-2" disabled={s.reauthBusy || s.adding !== null} onClick={() => void s.confirmReauth()}>패스키로 확인하고 이어서 하기</Button>
            </Notice>
          ) : s.error ? (
            <ToastOnChange tone="error" value={s.error} />
          ) : null}

          {s.added ? (
            <Notice tone="success" title={`${s.added.name}을(를) 추가했어요`}>
              이제 이 학교의 학교 관리자 계정을 발급할 수 있어요. <Link href="/platform/admin-accounts" className="font-semibold underline">학교 관리자 계정으로 이동</Link>
            </Notice>
          ) : null}

          {s.results !== null ? (
            <Card>
              <CardHeader title={`‘${s.searchedName}’ 검색 결과`} aside={`${s.results.length}곳`} />
              {s.results.length === 0 ? (
                <p role="status" className="px-4 pb-5 text-sm text-muted">담당 교육청에서 찾은 학교가 없어요. 이름을 다시 확인해 주세요.</p>
              ) : (
                <ul className="divide-y divide-line-soft">
                  {s.results.map((r) => <ResultRow key={r.neis_code} school={r} busy={s.adding === r.neis_code} disabled={s.adding !== null || s.needsReauth} onAdd={() => s.add(r.neis_code)} />)}
                </ul>
              )}
            </Card>
          ) : null}

          <Card>
            <CardHeader title="우리 교육청의 등록된 학교" aside={`${s.schools.length}곳`} />
            {s.schools.length === 0 ? (
              <p className="px-4 pb-5 text-sm text-muted">아직 등록된 학교가 없어요. 위에서 학교를 찾아 추가해 주세요.</p>
            ) : (
              <ul className="divide-y divide-line-soft">
                {s.schools.map((sc) => <li key={sc.school_id} className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-ink"><SchoolEmblem schoolId={sc.school_id} size={28} />{sc.name}</li>)}
              </ul>
            )}
          </Card>
        </div>
      ) : null}
    </>
  );
}

function ResultRow({ school: r, busy, disabled, onAdd }: { school: NeisSchool; busy: boolean; disabled: boolean; onAdd: () => void }) {
  const unsupported = r.school_level === null;
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
          {r.name}
          <span className="text-xs font-normal text-muted">{r.school_level ? LEVEL[r.school_level] : r.kind}{r.school_type ? ` · ${r.school_type}` : ""}</span>
        </p>
        {r.address ? <p className="truncate text-xs text-muted">{r.address}</p> : null}
        {unsupported ? <p className="text-xs text-warn">초·중·고등학교만 등록할 수 있어요.</p> : null}
      </div>
      {r.registered ? <Badge>등록됨</Badge> : (
        <Button size="sm" variant="primary" disabled={disabled || unsupported} onClick={onAdd}>{busy ? "추가 중…" : "추가"}</Button>
      )}
    </li>
  );
}
