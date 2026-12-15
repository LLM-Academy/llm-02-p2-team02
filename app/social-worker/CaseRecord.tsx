"use client";
// 어르신 기록 = 사례 일정에서 이름을 누르면 열려요 (채은 12/14: "재사정이면 1년에 관한 걸 보는 거잖아")
// 보는 기간: 재사정 = 지난 재사정부터 / 모니터링 = 지난 모니터링부터 / 서비스 중지 = 멈춘 날부터. 없는 기간은 빈 채로 둬요
import { useState, type CSSProperties, type ReactNode } from "react";
import Image from "next/image";
import RECORD_DATA from "@/lib/caseRecord.json"; // 해나님 최종본(12/14)에서 뽑은 날짜·점수·제공계획
import { DEMO_TODAY, avatarOf, draftRows, hasTags, itemMarks, nameOf, svcOf, type Case } from "@/lib/mock";
import type { AlertCheck, Elder, GroupCandidate } from "@/lib/types";
import ServiceCards from "./ServiceCards";
import { md, plus, utc, wd } from "@/lib/workdays";

type Rec = { prev: string; first: boolean; mon: string | null; tests: [name: string, iso: string, score: string][]; visits: number[]; plan: [group: string, name: string, per: string, n: string][]; stop?: [iso: string, days: number, why: string]; notes?: [date: string, text: string][] }; // notes = 서비스 중지인 분만
const RECORDS = RECORD_DATA as unknown as Record<string, Rec>;
export const lastNote = (id: string) => RECORDS[id]?.notes?.[0]?.[0]; // 서비스 중지인 분의 마지막 기록 날짜
const VISIT0 = "2026-09-29"; // visits = 이 날부터 며칠째
const days = (a: string, b: string) => Math.round((+utc(b) - +utc(a)) / 864e5);
const ymd = (iso: string, base: string) => (iso.slice(0, 4) === base.slice(0, 4) ? md(iso) : `${iso.slice(0, 4)}년 ${md(iso)}`);
type Dot = { iso: string; name: string; sub: string; k: "end" | "test" | "mon" | "now" };

export default function CaseRecord({ e, c, kindName, checked, onCheck, onBack, onDraft, move, moved, onMove, backName, marks, onWork, listWhy, trial, embed, onLinkNow, focus }: {
  e: Elder; c: Case | null; kindName: string; checked: boolean; onCheck: (on: boolean) => void; onBack: () => void; onDraft: () => void;
  move: GroupCandidate | null; moved: AlertCheck | null; onMove: (k: AlertCheck["kind"] | null) => void; // 돌봄군 전환 후보일 때만
  backName: string; marks: [name: string, cls: string][]; onWork: (k: "ask" | "next" | "link") => void; onLinkNow?: () => void; focus?: string; embed?: boolean; // 오늘 상세 [기록] 탭 안: 이름 줄·버튼 없이
  trial?: boolean; // 류정식 시험: 두 칸 · [업무 처리] 하나
  listWhy?: ReactNode; // 오늘의 목록에 있는 분만: 오른 이유 // 확인 요청·상담 준비·연계 추천은 오늘 화면 상세에서 해요
}) {
  const r = RECORDS[e.id], today = DEMO_TODAY.iso, kind = c?.kind ?? "재사정 도래";
  const mon = kind === "모니터링", stop = Boolean(r?.stop) && (kind === "서비스 중지 만료" || (!c && svcOf(e) === "서비스 중지")), soon = c && c.far !== "past" ? c : null;
  const start = !r ? null : stop ? r.stop![0] : mon && r.mon ? r.mon : r.prev;
  const due = soon?.iso ?? today, end = due > today ? due : today;
  const visits = !r || !start ? [] : r.visits.map((n) => plus(VISIT0, n)).filter((d) => d >= start && d <= today);
  const dots: Dot[] = !r || !start ? [] : [
    { iso: start, name: stop ? "서비스 멈춤" : mon ? "지난 모니터링" : r.first ? "처음 상담" : "지난 재사정", sub: ymd(start, today), k: "end" as const },
    ...r.tests.filter((t) => t[1] > start && t[1] <= today).map((t) => ({ iso: t[1], name: t[2] ? `${t[0]} ${t[2]}점` : `${t[0]} 검사`, sub: ymd(t[1], today), k: "test" as const })),
    ...(!mon && r.mon && r.mon > start ? [{ iso: r.mon, name: "모니터링", sub: ymd(r.mon, today), k: "mon" as const }] : []),
    ...(end > today ? [{ iso: today, name: "오늘", sub: md(today), k: "now" as const }] : []),
    { iso: end, name: soon ? (stop ? "중지 끝남" : mon ? "이번 모니터링" : "이번 재사정") : "오늘", sub: ymd(end, today), k: "end" as const },
  ].sort((a, b) => a.iso.localeCompare(b.iso));
  const total = start ? Math.max(1, days(start, end)) : 1, at = (iso: string) => 5 + (days(start!, iso) / total) * 90; // 왼쪽에서 몇 %
  // 글자가 겹치지 않게: 위 → 아래 → 더 위 → 더 아래 순서로 빈 자리에
  const free = [-99, -99, -99, -99], placed = dots.map((d) => { const x = at(d.iso), i = Math.max(0, free.findIndex((f) => x - f >= 10)); free[i] = x; return { ...d, x, lane: i }; });

  const { rows } = draftRows(e), has = rows.filter((x) => x.last), changed = has.filter((x) => x.mark !== "same"), none = rows.filter((x) => !x.last);
  const notes: [string, string][] = stop ? r!.notes ?? [] : e.records.filter((x) => x.text && !/특이사항 없음/.test(x.text)).slice(-4).reverse().map((x) => [x.date, x.text!]);
  const before = r?.first ? "처음 답" : r && r.prev.slice(0, 4) < today.slice(0, 4) ? "작년 답" : "지난번 답";
  const left = soon ? days(today, soon.iso) : 0;
  return (
    <div className={embed ? "cr embed" : `panel board-one cr ${trial ? "try" : ""}`}>
      <div className="cr-h">
        {!embed && <button className="det-back" onClick={onBack}>← {backName}</button>}
        {!embed && <><Image className="av av-img" src={avatarOf(e.id)} alt="" width={56} height={56} unoptimized />
        <div><h3>{nameOf(e.id)}{marks.map(([n, k]) => <mark key={n} className={`cr-m ${k}`}>{n}</mark>)}</h3><span className="muted">{e.age ? `${e.age}세 ${e.sex ?? ""} · ` : ""}{e.dong}</span>{trial && (e.links ?? []).filter((l) => l.state === "진행").map((l) => <button key={l.kind} className="lk-now" onClick={onLinkNow}>✓ 연계 중 <b>{l.org ?? l.kind}</b> · {l.date} 선택</button>)}</div>
        {trial ? <div className="cr-w"><button className="cr-go" onClick={() => onWork("ask")}>업무 처리 ▸</button></div> : <div className="cr-w">{([["ask", "확인 요청"], ["next", "상담 준비"], ["link", "연계 추천"]] as const).map(([k, n]) => <button key={k} className={k === "link" ? "to-a3" : undefined} onClick={() => onWork(k)}>{k === "link" && <i className="a3-tag">비서 3</i>}{n}</button>)}</div>}</>}
        {soon && <div className="cr-due"><b>{ymd(soon.iso, today)} ({wd(soon.iso)}) {kindName}</b><span className={left < 0 ? "c-late" : ""}>{left < 0 ? `${-left}일 지남` : left === 0 ? "오늘" : `${left}일 남음`}{soon.due ? ` · 원래 기한 ${md(soon.due)}` : ""}</span></div>}
        {soon && !soon.far && <div className="cr-b">{soon.draft && <button className="ghost" onClick={onDraft}>재사정 초안</button>}<button className={checked ? "ghost" : "btn pri"} onClick={() => onCheck(!checked)}>{checked ? "✓ 확인함 · 되돌리기" : "확인함"}</button></div>}
      </div>

      {listWhy}
      {/* 이 화면에서 정하는 것은 첫 단계(재사정할지)뿐. 군 변경은 재사정 → 사례실무회의 → 시·군·구 승인 (업무매뉴얼 33·66쪽, 사업안내 56쪽) */}
      {move && <div className={`cr-mv ${moved ? "done" : ""}`}>
        <div><b>{!moved ? "돌봄군 전환 검토" : moved.kind === "확인" ? "✓ 재사정하기로 했어요" : "이번에는 해당 없음으로 했어요"}<small>일반 → 중점{moved && ` · ${moved.date}`}</small></b>
          <p><strong>{move.item.replace(/^P-\d+ /, "")} 나빠짐</strong> · {move.date} &ldquo;{move.phrase}&rdquo;</p>
          {moved?.kind !== "무시" && <ol>{["재사정", "사례실무회의", "시·군·구 승인", "중점돌봄군"].map((x, i) => <li key={x} className={moved && i === 0 ? "on" : ""}>{x}</li>)}</ol>}</div>
        <div className="cr-b">{!moved ? <><button className="ghost" onClick={() => onMove("무시")}>해당 없음</button><button className="btn pri" onClick={() => onMove("확인")}>재사정하기</button></>
          : <>{moved.kind === "확인" && <button className="ghost" onClick={onDraft}>재사정 초안</button>}<button className="ghost" onClick={() => onMove(null)}>되돌리기</button></>}</div>
      </div>}

      {trial ? <div className="cr-2">
        <div className="cr-2m">
          {r && start && <section><h4>{stop ? "멈춘 뒤" : mon ? "지난 모니터링 뒤" : total > 300 ? "지난 1년" : r.first ? "처음 상담 뒤" : "지난 재사정 뒤"}{stop && <small>{r.stop![2]} · {r.stop![1]}일 예정</small>}</h4>
        <div className="cr-line" style={{ "--up": placed.some((d) => d.lane === 2) ? "102px" : "60px", "--down": placed.some((d) => d.lane === 3) ? "104px" : placed.some((d) => d.lane === 1) ? "62px" : "22px" } as CSSProperties}>
          <i className="cr-base" />
          {visits.length > 0 && <i className="cr-visit" style={{ left: `${at(visits[0])}%`, width: `${Math.max(1, at(visits.at(-1)!) - at(visits[0]))}%` }} />}
          {placed.map((d) => <div key={d.name + d.iso} className={`cr-dot ${d.k} l${d.lane}`} style={{ left: `${d.x}%` }}><i /><span><b>{d.name}</b><small>{d.sub}</small></span></div>)}
        </div>
        <p className="cr-v">{visits.length ? <><i />방문·전화 <b>{visits.length}건</b> ({md(visits[0])}{visits.length > 1 && `~${md(visits.at(-1)!)}`}){visits[0] === plus(VISIT0, r.visits[0]) && start < VISIT0 && " · 그 앞 방문 기록은 데이터에 없어요"}</> : "이 기간에는 방문·전화 기록이 없어요"}</p>
      </section>}
          {trial && <TaggedNotes e={e} focus={focus} />}
          {!trial && notes.length > 0 && <section><h4>최근 기록</h4>{notes.map((n, i) => <p key={i} className="cr-n"><b>{n[0]}</b>{n[1]}</p>)}{trial && e.records.filter((x) => x.text && !/특이사항 없음/.test(x.text)).length > 4 && <details className="cr-old"><summary>지난 기록 더 보기</summary>{e.records.filter((x) => x.text && !/특이사항 없음/.test(x.text)).slice(-14, -4).reverse().map((x, i) => <p key={i} className="cr-n"><b>{x.date}</b>{x.text}</p>)}</details>}</section>}
        </div>
        <div className="cr-2s">
          {!stop && (has.length > 0 || !mon) && <section><h4>{before}과 요즘 모습<small>요즘 = 최근 4주 기록</small></h4>
        {has.length > 0 ? <div className="cr-t"><div className="cr-th"><span>물어볼 것</span><span>{before}</span><span>요즘 기록</span></div>
          {[...changed, ...has.filter((x) => x.mark === "same")].map((x) => <div key={x.q} className={x.mark !== "same" ? "diff" : ""}><b>{x.name}</b><span>{x.before}</span><span><em>{x.last!.r.date}</em> {x.last!.quote}{x.mark !== "same" && <strong>{x.mark}</strong>}</span></div>)}</div>
        : <p className="muted">{hasTags(e) ? "최근 기록에서 견줄 만한 이야기를 찾지 못했어요" : "아직 태그를 붙이지 않아서 견주지 못했어요"}</p>}
        {!mon && hasTags(e) && none.length > 0 && <details className="cr-none"><summary>기록이 없어 직접 물어볼 문항 <b>{none.length}개</b></summary><p>{none.map((x) => x.name).join(" · ")}</p></details>}
      </section>}
          {r && <section><h4>{stop ? "멈추기 전 서비스" : "지금 받는 서비스"}</h4><ServiceCards plan={r.plan} stopped={stop} /></section>}
          <section className="cr-basic"><h4>기본 정보</h4><p>{e.age ? `${e.age}세 ${e.sex ?? ""} · ` : ""}{e.dong} · {e.group}돌봄군<br />생활지원사 {e.worker}</p></section>
        </div>
      </div> : <>
      {r && start && <section><h4>{stop ? "멈춘 뒤" : mon ? "지난 모니터링 뒤" : total > 300 ? "지난 1년" : r.first ? "처음 상담 뒤" : "지난 재사정 뒤"}{stop && <small>{r.stop![2]} · {r.stop![1]}일 예정</small>}</h4>
        <div className="cr-line" style={{ "--up": placed.some((d) => d.lane === 2) ? "102px" : "60px", "--down": placed.some((d) => d.lane === 3) ? "104px" : placed.some((d) => d.lane === 1) ? "62px" : "22px" } as CSSProperties}>
          <i className="cr-base" />
          {visits.length > 0 && <i className="cr-visit" style={{ left: `${at(visits[0])}%`, width: `${Math.max(1, at(visits.at(-1)!) - at(visits[0]))}%` }} />}
          {placed.map((d) => <div key={d.name + d.iso} className={`cr-dot ${d.k} l${d.lane}`} style={{ left: `${d.x}%` }}><i /><span><b>{d.name}</b><small>{d.sub}</small></span></div>)}
        </div>
        <p className="cr-v">{visits.length ? <><i />방문·전화 <b>{visits.length}건</b> ({md(visits[0])}{visits.length > 1 && `~${md(visits.at(-1)!)}`}){visits[0] === plus(VISIT0, r.visits[0]) && start < VISIT0 && " · 그 앞 방문 기록은 데이터에 없어요"}</> : "이 기간에는 방문·전화 기록이 없어요"}</p>
      </section>}
      {(stop || mon || !has.length) && notes.length > 0 && <section><h4>최근 기록</h4>{notes.map((n, i) => <p key={i} className="cr-n"><b>{n[0]}</b>{n[1]}</p>)}</section>}
      {!stop && (has.length > 0 || !mon) && <section><h4>{before}과 요즘 모습<small>요즘 = 최근 4주 기록</small></h4>
        {has.length > 0 ? <div className="cr-t"><div className="cr-th"><span>물어볼 것</span><span>{before}</span><span>요즘 기록</span></div>
          {[...changed, ...has.filter((x) => x.mark === "same")].map((x) => <div key={x.q} className={x.mark !== "same" ? "diff" : ""}><b>{x.name}</b><span>{x.before}</span><span><em>{x.last!.r.date}</em> {x.last!.quote}{x.mark !== "same" && <strong>{x.mark}</strong>}</span></div>)}</div>
        : <p className="muted">{hasTags(e) ? "최근 기록에서 견줄 만한 이야기를 찾지 못했어요" : "아직 태그를 붙이지 않아서 견주지 못했어요"}</p>}
        {!mon && hasTags(e) && none.length > 0 && <details className="cr-none"><summary>기록이 없어 직접 물어볼 문항 <b>{none.length}개</b></summary><p>{none.map((x) => x.name).join(" · ")}</p></details>}
      </section>}
      {r && <section><h4>{stop ? "멈추기 전 서비스" : "지금 받는 서비스"}</h4><ServiceCards plan={r.plan} stopped={stop} /></section>}
      </>}
    </div>
  );
}

// 류정식 시험 (채은 12/15): 원문은 모두 남기고 읽기만 쉽게 — 항목 칩으로 골라 보기 · 방문/전화 · 태그 근거(원문 그대로)에 형광펜 · 달별로 묶고 지난 달은 접기
// 근거는 은혜님 태그 구조의 "메모 근거"(원문 그대로) 자리. 실제 연결이면 서버 태그(e.marks), 예시 모드는 임시 태그라서 태그 있는 분만 칠해져요
function TaggedNotes({ e, focus }: { e: Elder; focus?: string }) {
  const [item, setItem] = useState<string | null>(focus ?? null), [way, setWay] = useState<"방문" | "전화" | null>(null), [open, setOpen] = useState<string[]>([]);
  const tags = itemMarks(e).filter((m) => e.marks || m.quote !== m.r.text); // 예시 모드의 식사량 대신 줄은 빼요
  const recs = e.records.filter((x) => x.text && !/특이사항 없음/.test(x.text)).slice(-14).reverse();
  const tagsOf = (r: (typeof recs)[number]) => tags.filter((t) => t.r === r && t.dir !== "괜찮음");
  const items = [...new Set(tags.filter((t) => t.dir === "나빠짐").map((t) => t.item))].map((k) => [k, recs.filter((r) => tagsOf(r).some((t) => t.item === k && t.dir === "나빠짐")).length] as const).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const shown = recs.filter((r) => (!item || tagsOf(r).some((t) => t.item === item && t.dir === "나빠짐")) && (!way || r.way === way));
  const months = [...new Set(shown.map((r) => r.date.split("/")[0]))];
  const paint = (text: string, ts: typeof tags) => {
    const marks = ts.map((t) => ({ q: t.quote, i: text.indexOf(t.quote), bad: t.dir === "나빠짐" })).filter((m) => m.i >= 0 && m.q !== text).sort((a, b) => a.i - b.i);
    const out: ReactNode[] = []; let at = 0;
    marks.forEach((m, k) => { if (m.i < at) return; out.push(text.slice(at, m.i), <mark key={k} className={m.bad ? "tn-bad" : "tn-good"}>{m.q}</mark>); at = m.i + m.q.length; });
    out.push(text.slice(at)); return out;
  };
  return (
    <section className="tn"><h4>최근 기록 <small>{recs.length}건</small></h4>
      <div className="tn-f" role="group" aria-label="기록 골라 보기">
        <button className={!item ? "on" : ""} onClick={() => setItem(null)}>전체 {recs.length}</button>
        {items.map(([k, n]) => <button key={k} className={item === k ? "on" : ""} onClick={() => setItem(item === k ? null : k)}>{k} {n}</button>)}
        <span className="tn-w">{(["방문", "전화"] as const).map((w) => <button key={w} className={way === w ? "on" : ""} onClick={() => setWay(way === w ? null : w)}>{w}만</button>)}</span>
      </div>
      {!shown.length && <p className="muted">고른 조건에 맞는 기록이 없어요</p>}
      {months.map((m, mi) => {
        const rs = shown.filter((r) => r.date.split("/")[0] === m), isOpen = mi === 0 || Boolean(item || way) || open.includes(m);
        return <div key={m} className="tn-m"><button className="tn-mh" aria-expanded={isOpen} onClick={() => mi > 0 && !item && !way && setOpen(isOpen ? open.filter((x) => x !== m) : [...open, m])}>{m}월 <small>{rs.length}건</small>{mi > 0 && !item && !way && <i>{isOpen ? "⌃" : "⌄"}</i>}</button>
          {isOpen && rs.map((r, i) => <p key={r.date + i} className="cr-n tn-r"><b>{r.date}</b>{r.way && <span className="tn-way">{r.way}</span>}<span>{paint(r.text!, tagsOf(r))}</span></p>)}</div>;
      })}
      {tags.length > 0 && <p className="tn-foot"><mark className="tn-bad">칠한 말</mark> = AI가 메모에서 찾은 근거{!e.marks && " · 임시 태그"} · 원문은 그대로예요</p>}
    </section>
  );
}
