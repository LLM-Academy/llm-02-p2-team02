"use client";
// 왼쪽 메뉴 "연계 진행 중": 채택한 연계를 한곳에 모아요 = Agent 03 "후속 업무 등록" (채은 요청 · 혜림 12/16)
// 어르신 · 기관 · 채택한 날 · 그 뒤 기록. 새로 저장하는 것 없이 어르신의 links 와 records 만 읽어요
import Image from "next/image";
import { useState } from "react";
import { INST, WIDE, type LinkKind } from "@/lib/links";
import { avatarOf, daysSince, itemMarks, lt, nameOf } from "@/lib/mock";
import type { Elder, LinkRec } from "@/lib/types";
import { IconCall, IconVisit } from "@/components/icons";
import "./links.css";

type Row = { e: Elder; l: LinkRec; after: Elder["records"]; worse: boolean };
/** 어르신들의 진행 중인 연계. 다시 나빠진 분 → 최근에 채택한 순서 */
export function linkRows(elders: Elder[]): Row[] {
  return elders.flatMap((e) => (e.links ?? []).filter((l) => l.state === "진행").map((l) => {
    const after = e.records.filter((r) => r.text && lt(l.date, r.date)).reverse(); // 채택한 다음 날부터, 새것이 위
    // 식사량은 itemMarks가 평소와 견줘서 봐요. 원래 적게 드시는 분의 "소량"은 나빠짐이 아니에요 (은혜 12/16)
    const bad = itemMarks(e).filter((m) => m.dir === "나빠짐").map((m) => m.r);
    return { e, l, after, worse: after.some((r) => bad.includes(r)) };
  })).sort((a, b) => Number(b.worse) - Number(a.worse) || daysSince(a.l.date) - daysSince(b.l.date));
}
const telOf = (e: Elder, l: LinkRec) => [...(INST[e.gu ?? "달서구"]?.[l.kind as LinkKind] ?? []), ...(WIDE[l.kind as LinkKind] ?? [])].find((o) => o.name === l.org)?.tel;

/** 이름 아래 "연계 중" 유리 배지. 상세·기록 화면이 같이 써요. 누르면 연계 추천이 열려요 (혜림 12/16) */
export function LinkBadges({ e, onOpen }: { e: Elder; onOpen?: () => void }) {
  const live = (e.links ?? []).filter((l) => l.state === "진행");
  return live.length > 0 && (
    <div className="lk-bs">{live.map((l) => <button key={l.kind} className="lk-b" onClick={onOpen} title={`${l.org ?? l.kind} · 연계 추천 보기`}>
      <i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>연계 중</i><b>{l.org ?? l.kind}</b><small>{l.date} 선택</small></button>)}</div>
  );
}

export default function LinkBoard({ elders, onRecord, onLink, onToday }: { elders: Elder[]; onRecord: (id: string) => void; onLink: (id: string) => void; onToday: () => void }) {
  const [only, setOnly] = useState<"all" | "worse" | "quiet">("all");
  const rows = linkRows(elders), worse = rows.filter((r) => r.worse), quiet = rows.filter((r) => !r.after.length);
  const shown = only === "worse" ? worse : only === "quiet" ? quiet : rows;
  return (
    <section className="panel board-one pg lb" aria-label="연계 진행 중">
      <div className="ph"><h3>연계 진행 중 <small>{rows.length}건</small></h3><span className="muted">연계 추천에서 채택한 연계가 여기에 모여요</span></div>
      {rows.length === 0 ? (
        <div className="lb-none"><b>아직 채택한 연계가 없어요</b><span>어르신의 [연계 추천]에서 기관을 고르고 채택하면 여기에 나와요.</span><button className="btn pri" onClick={onToday}>오늘의 목록 보기</button></div>
      ) : <>
        <div className="lp-tabs" role="group" aria-label="골라 보기">
          {([["all", "전체", rows], ["worse", "다시 나빠짐", worse], ["quiet", "새 기록 없음", quiet]] as const).map(([k, n, list]) => <button key={k} className={only === k ? "on" : ""} aria-pressed={only === k} onClick={() => setOnly(k)}>{n} {list.length}</button>)}
        </div>
        {!shown.length && <p className="muted">여기에 맞는 연계가 없어요</p>}
        {shown.length > 0 && <ul className="lb-list">
          {shown.map(({ e, l, after, worse: bad }) => {
            const days = daysSince(l.date), tel = telOf(e, l);
            return (
              <li key={`${e.id}${l.kind}`}>
                <div className="lb-who"><Image src={avatarOf(e.id)} alt="" width={64} height={64} unoptimized />
                  <div><button className="lb-n" onClick={() => onRecord(e.id)}>{nameOf(e.id)}</button><span>{e.dong} · {e.group}돌봄군</span><span>생활지원사 {e.worker}</span></div></div>
                <div className="lb-org"><small>연계한 기관</small><b>{l.org ?? l.kind}</b><span>{l.kind}{tel && ` · ${tel}`}</span></div>
                <div className="lb-day"><small>채택한 날</small><b>{l.date}</b><span>{days > 0 ? `${days}일 지남` : "오늘"}</span></div>
                <div className="lb-after"><small>그 뒤 기록 {after.length}건{bad && <mark>다시 나빠짐</mark>}</small>
                  {after.length ? after.slice(0, 2).map((r, i) => <p key={i}><i className={`tn-way ${r.way === "전화" ? "call" : "visit"}`} role="img" aria-label={r.way ?? "기록"} title={r.way}>{r.way === "전화" ? <IconCall /> : <IconVisit />}</i><b>{r.date}</b><span title={r.text}>{r.text}</span></p>)
                    : <p className="muted">아직 새 기록이 없어요</p>}</div>
                <div className="lb-btns"><button className="btn sm" onClick={() => onLink(e.id)}>연계 보기</button></div>
              </li>
            );
          })}
        </ul>}
      </>}
    </section>
  );
}
