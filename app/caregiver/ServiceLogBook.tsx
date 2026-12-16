"use client";
// 업무일지 작성하기 (신은혜 12/15) — 어르신을 고르면 한 달 치 서식 제10호 표가 나와요
// - 메인의 "업무일지 작성하기" 카드를 누르면 열려요 (CaregiverApp 의 "logs" 화면).
// - 표는 components/ServiceLogSheet.tsx 에 있어요. 여기서는 [수정하기]가 있어요.
// - 진짜 연결: GET /api/service-logs 로 DB "방문기록"에서 읽고, [수정하기] → PATCH /api/service-logs 로 덮어써요.
// - 예시 모드: 화면이 가진 예시 기록과 이번에 저장한 줄(fresh)로 표를 만들어요. 고친 내용은 화면에만 남아요.
// - 정부 시스템 입력을 대신하지 않아요.
import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";
import * as memoApi from "@/lib/memoApi";
import { avatarOf } from "@/lib/mock";
import type { Elder } from "@/lib/types";
import { IconGo } from "@/components/icons";
import ServiceLogSheet, { demoRows, elderName, shiftMonth, type FreshLog, type LogRow } from "@/components/ServiceLogSheet";

export type { FreshLog };
type Props = { elders: Elder[]; todayIso: string; fresh: FreshLog[]; bar: (title: string, back?: () => void) => ReactNode; onBack: () => void };

export default function ServiceLogBook({ elders, todayIso, fresh, bar, onBack }: Props) {
  const thisMonth = todayIso.slice(0, 7);
  const [editing, setEditing] = useState(false);
  const leave = (go: () => void) => { if (!editing || window.confirm("고치던 업무일지를 아직 저장하지 않았어요. 저장하지 않고 나갈까요?")) go(); };
  const [who, setWho] = useState<string | null>(null);
  const [month, setMonth] = useState(thisMonth);
  const [got, setGot] = useState<{ key: string; rows: LogRow[]; err: string } | null>(null);
  const e = elders.find((x) => x.id === who) ?? null;
  const key = `${who}|${month}`;

  useEffect(() => {
    if (!e) return;
    let off = false;
    const k = `${e.id}|${month}`;
    (memoApi.LIVE ? memoApi.monthLog(e.id, month) : Promise.resolve(demoRows(e, month, fresh)))
      .then((rows) => { if (!off) setGot({ key: k, rows, err: "" }); })
      .catch((x: unknown) => { if (!off) setGot({ key: k, rows: [], err: x instanceof Error ? x.message : "불러오지 못했어요." }); });
    return () => { off = true; };
  }, [e, month, fresh]);

  /* ---------- 1. 어르신 고르기 ---------- */
  if (!e) return (
    <div className="cg-shell">
      {bar("업무일지 작성하기", onBack)}
      <div className="body tint">
        <div className="muted">어르신을 고르면 이번 달 서식 제10호가 나와요.</div>
        {elders.map((x) => (
          <button key={x.id} className="row" onClick={() => { setWho(x.id); setMonth(thisMonth); }}>
            <Image className="row-pf" src={avatarOf(x.id)} alt="" width={40} height={40} unoptimized />
            <span className="tx"><span className="nm">{elderName(x)}</span><span className="muted">{[x.age && `${x.age}세`, x.sex, x.dong].filter(Boolean).join(" · ")}</span></span>
            <span className="go">보기 <IconGo /></span>
          </button>
        ))}
      </div>
    </div>
  );

  /* ---------- 2. 한 달 표 ---------- */
  const ready = got?.key === key ? got : null;
  return (
    <div className="cg-shell f10-wide">
      {bar(`업무일지 작성하기 · ${elderName(e)}`, () => leave(() => setWho(null)))}
      <div className="body tint">
        <div className="f10-nav">
          <button className="btn sm" onClick={() => leave(() => setMonth(shiftMonth(month, -1)))}>← 지난달</button>
          <b>{month.slice(0, 4)}년 {+month.slice(5)}월</b>
          <button className="btn sm" disabled={month >= thisMonth} onClick={() => leave(() => setMonth(shiftMonth(month, 1)))}>다음 달 →</button>
        </div>
        <div className="muted">업무내용과 시간만 고칠 수 있어요. 소요시간은 저절로 계산되고, 메모 원문은 그대로 남아요.</div>
        <ServiceLogSheet key={key} elder={e} month={month} rows={ready ? ready.rows : null} error={ready?.err}
          onSave={(id, patch) => memoApi.updateLog(id, patch)} onEditing={setEditing} />
        <div className="muted">업무내용은 AI가 그날 메모로 쓴 글이에요. 맞는지 확인하고 저장해 주세요.</div>
        <div className="muted">정부 시스템을 대체하지 않아요.{memoApi.LIVE ? "" : " 지금은 예시 화면이라 고친 내용이 화면에만 남고, 지난 예시 기록에는 업무내용·종료시간이 없어요."}</div>
      </div>
    </div>
  );
}
