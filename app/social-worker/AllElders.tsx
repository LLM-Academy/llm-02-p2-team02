"use client";
// 전체 어르신 = 동네별 명단 + 지도 (채은 12/14 "다른 사람들이 다 있는 페이지" · "동네별이 낫겠다"). 순위·점수·동별 점수는 보여 주지 않아요
import type { ReactNode } from "react";
import Image from "next/image";
import { DEMO_TODAY, avatarOf, nameOf, svcOf, type Case } from "@/lib/mock";
import type { Elder, Emergency, TodayItem } from "@/lib/types";
import { CASE_KINDS } from "./CaseBoard";
import { lastNote } from "./CaseRecord";
import TownMap from "./TownMap";

export type AllView = { map: boolean; only: string | null };
type Props = {
  elders: Elder[]; emergencies: Emergency[]; today: TodayItem[]; moveIds: string[]; nextOf: (id: string) => Case | undefined; // moveIds = 돌봄군 전환 검토 중인 분
  view: AllView; setView: (v: AllView) => void; dong: string | null; onDong: (d: string | null) => void; onChoose: (id: string) => void;
};
const ko = (a: string, b: string) => a.localeCompare(b, "ko", { numeric: true });

export default function AllElders({ elders, emergencies, today, moveIds, nextOf, view, setView, dong, onDong, onChoose }: Props) {
  const em = new Set(emergencies.filter((x) => !x.status).map((x) => x.elderId)), list = new Set(today.map((x) => x.elderId)), move = new Set(moveIds);
  const FILTERS: [name: string, test: (e: Elder) => boolean][] = [["긴급", (e) => em.has(e.id)], ["오늘의 목록", (e) => list.has(e.id)], ["전환 검토", (e) => move.has(e.id)], ["중점돌봄군", (e) => e.group === "중점"], ["서비스 중지", (e) => svcOf(e) !== "서비스중"]];
  const test = FILTERS.find((f) => f[0] === view.only)?.[1] ?? (() => true), hit = elders.filter(test);
  const dongs = [...new Set(elders.map((e) => e.dong))].sort(ko).map((d) => ({ d, es: hit.filter((e) => e.dong === d).sort((a, b) => ko(a.name ?? a.id, b.name ?? b.id)) }));
  const head: ReactNode = (
    <div className="al-h"><h3>전체 어르신 <em>{elders.length}명</em></h3>
      <div className="al-v" role="group" aria-label="보는 방법">{[["동네별", false], ["지도", true]].map(([n, m]) => <button key={String(n)} aria-pressed={view.map === m} onClick={() => setView({ ...view, map: Boolean(m) })}>{n}</button>)}</div>
      {!view.map && <div className="al-f" role="group" aria-label="골라 보기">{FILTERS.map(([n, t]) => { const c = elders.filter(t).length; return <button key={n} aria-pressed={view.only === n} disabled={!c && view.only !== n} onClick={() => setView({ ...view, only: view.only === n ? null : n })}>{n} <b>{c}</b></button>; })}</div>}
    </div>
  );
  if (view.map) return <TownMap head={head} elders={elders} emergencies={emergencies} today={today} dong={dong} onDong={onDong} onChoose={onChoose} />;

  const shown = dongs.filter((g) => g.es.length && (!dong || g.d === dong));
  return (
    <div className="panel board-one al">
      {head}
      <div className="al-b">
        <nav className="al-d" aria-label="동네">
          <button aria-pressed={!dong} onClick={() => onDong(null)}><span>모든 동네</span><b>{hit.length}</b></button>
          {dongs.map((g) => <button key={g.d} aria-pressed={dong === g.d} className={g.es.length ? "" : "zero"} onClick={() => onDong(dong === g.d ? null : g.d)}><span>{g.d}</span>{g.es.some((e) => em.has(e.id) || list.has(e.id)) && <i className={g.es.some((e) => em.has(e.id)) ? "em" : ""} title="긴급이나 오늘의 목록에 있는 분이 있어요" />}<b>{g.es.length}</b></button>)}
        </nav>
        <div className="al-l" key={`${dong}|${view.only}`}>
          {shown.map((g) => <section key={g.d}><h4>{g.d} <small>{g.es.length}명</small></h4>
            <div className="al-g">{g.es.map((e) => { const n = nextOf(e.id), last = lastNote(e.id) ?? e.records.at(-1)?.date, sv = svcOf(e); return (
              <button key={e.id} className="al-c" onClick={() => onChoose(e.id)}>
                <Image src={avatarOf(e.id)} alt="" width={44} height={44} unoptimized />
                <span><b>{nameOf(e.id).replace(/ 어르신$/, "")}</b><small>{e.age ? `${e.age}세 ${e.sex ?? ""}` : e.id}</small>
                  {em.has(e.id) && <mark className="em">긴급</mark>}{list.has(e.id) && <mark className="li">오늘의 목록</mark>}{move.has(e.id) && <mark>전환 검토</mark>}{e.group === "중점" && <mark>중점</mark>}{sv !== "서비스중" && <mark className="st">{sv}</mark>}
                  <em>{last ? `최근 기록 ${last}` : "기록 없음"}{n && ` · ${CASE_KINDS.find((k) => k[0] === n.kind)?.[1] ?? n.kind} ${n.iso.slice(0, 4) === DEMO_TODAY.iso.slice(0, 4) ? "" : `${n.iso.slice(0, 4)}년 `}${n.date}`}</em></span>
              </button>); })}</div></section>)}
          {!shown.length && <p className="muted">{dong ? `${dong}에는 ` : ""}여기에 맞는 분이 없어요</p>}
        </div>
      </div>
    </div>
  );
}
