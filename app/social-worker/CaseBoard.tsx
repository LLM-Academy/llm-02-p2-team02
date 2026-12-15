"use client";
// 사례 일정 = 달력 (채은 12/14: 재사정만 보이던 것 → 숫자판 → "캘린더 방식")
// 한 달씩, 앞뒤 달로 넘길 수 있어요. 지난 날은 "한 사람 수"만. 이름을 누르면 바로 옆에 작은 창이 떠요. 초안과 명단은 화면 위에 큰 창으로. 달력 아래 = 돌봄군 전환 검토(기한 없음 · 업무매뉴얼 66쪽) / 하반기 검사 남은 분(12/31까지). 쉬는 날이 기한이면 그 전 평일 칸에. 휴대폰에서는 날짜 순서 목록
import { useEffect, useState, type ReactNode } from "react";
import { DEMO_TODAY, nameOf, type Case } from "@/lib/mock";
import type { Elder, GroupCandidate } from "@/lib/types";
import { addMonth, holiday, isOff, md, monthDays, utc, wd } from "@/lib/workdays";

export type ColKey = "late" | "week" | "next" | "later";
export type CasePick = { col: ColKey | null } | { day: string; id?: string } | { extra: string }; // 맨 위 숫자 / 달력 날짜·이름 / 날짜 없는 일
export const CASE_KINDS: [kind: string, name: string][] = [["재사정 도래", "재사정"], ["모니터링", "모니터링"], ["서비스 중지 만료", "서비스 중지 끝남"], ["사후관리 시기", "사후관리 끝남"], ["연락 확인", "사후관리 연락"]];
const TESTS = ["우울", "기억력", "낙상"] as const;
const MAX = 3; // 하루에 먼저 보여 줄 사람 수 (채은 12/14)
const keyOf = (c: Case) => `${c.kind}|${c.elderId}`;
const kindNo = (k: string) => CASE_KINDS.findIndex((x) => x[0] === k);

type Props = {
  cols: { k: ColKey; name: string; hint: string; rows: Case[] }[];
  plan: Case[]; month: string | null; setMonth: (ym: string | null) => void; // plan = 다른 달에만 나오는 일정 (30일보다 뒤 / 이미 한 것)
  pick: CasePick; setPick: (p: CasePick | null) => void;
  checkedOf: (c: Case) => { date: string } | undefined; onCheck: (c: Case, on: boolean) => void;
  elder: (id: string) => Elder; choose: (id: string, c?: Case) => void; // 어르신 기록 열기
  candidates: GroupCandidate[]; decided: string[]; /* 재사정하기로 한 분 */ onCandidate: (id: string, kind: "확인" | "무시") => void;
  untested: Record<(typeof TESTS)[number], string[]>;
  changes: { elderId: string; before: string; after: string; date: string }[];
  draftId: string | null; setDraftId: (id: string | null) => void; draft: (e: Elder) => ReactNode; demo: boolean;
};

export default function CaseBoard({ cols, plan, month, setMonth, pick, setPick, checkedOf, onCheck, elder, choose, candidates, decided, onCandidate, untested, changes, draftId, setDraftId, draft, demo }: Props) {
  const kindName = (k: string) => CASE_KINDS.find((x) => x[0] === k)?.[1] ?? k;
  const [more, setMore] = useState<string | null>(null); // "+n명 더"로 펼친 날
  const [hide, setHide] = useState<string[]>([]); // 종류 버튼으로 끈 것
  const today = DEMO_TODAY.iso;
  const open = (c: Case) => !c.far && (c.overdue || !checkedOf(c)), done = (c: Case) => c.far === "past" || (!c.far && !open(c));
  const all = [...cols.flatMap((c) => c.rows), ...plan], seen = (c: Case) => !hide.includes(c.kind);
  const extra = "extra" in pick ? pick.extra : null;
  const go = (p: CasePick) => { setDraftId(null); setPick(p); };
  const opened = !("col" in pick) || Boolean(draftId);
  useEffect(() => { // 바깥을 누르거나 Esc를 누르면 닫혀요
    if (!opened) return;
    const close = () => { if (draftId) setDraftId(null); else setPick(null); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    const down = (e: PointerEvent) => { if (!(e.target as Element).closest(".cal-pop, .cal-modal, .cal-e, .cal-did, .cal-more, .cal-n button, .cb-two button, .cb-chg")) close(); };
    document.addEventListener("keydown", key); document.addEventListener("pointerdown", down);
    return () => { document.removeEventListener("keydown", key); document.removeEventListener("pointerdown", down); };
  }, [opened, draftId, setDraftId, setPick]);
  const thisYm = today.slice(0, 7), ym = month ?? thisYm, yms = all.map((c) => c.iso.slice(0, 7)).sort();
  const days = monthDays(ym), move = (n: number) => { const t = addMonth(ym, n); setMore(null); setMonth(t === thisYm ? null : t); };
  const inMonth = all.filter((c) => c.iso.slice(0, 7) === ym);
  const late = all.filter((c) => c.overdue && seen(c)), onDay = (iso: string) => all.filter((c) => c.iso === iso && seen(c));
  const colRows = "col" in pick ? cols.filter((c) => !pick.col || c.k === pick.col).flatMap((c) => c.rows) : [];
  const inPick = (iso: string) => ("day" in pick ? pick.day === iso : "col" in pick && Boolean(pick.col) && colRows.some((c) => c.iso === iso));
  const pill = (c: Case) => <button key={keyOf(c)} className={`cal-e k${kindNo(c.kind)} ${done(c) ? "done" : ""} ${"day" in pick && pick.id === keyOf(c) ? "on" : ""}`} title={`${kindName(c.kind)} · ${nameOf(c.elderId)}`} aria-label={`${md(c.iso)} ${kindName(c.kind)} ${nameOf(c.elderId)}`} onClick={() => go({ day: c.iso, id: keyOf(c) })}><i aria-hidden="true">{done(c) && "✓"}</i>{nameOf(c.elderId).replace(/ 어르신$/, "")}</button>;
  const halfEnd = `${today.slice(0, 4)}-${today.slice(5) < "07-01" ? "06-30" : "12-31"}`; // 우울·기억력은 반기 1회, 낙상은 연 2회 이상 (사업안내 108~113쪽)
  const day = "day" in pick ? pick.day : null;
  const list = "day" in pick ? all.filter((c) => c.iso === pick.day && (!pick.id || keyOf(c) === pick.id)).filter(seen) : [];
  const pop = (where: string) => day && list.length > 0 && <div className={`cal-pop ${where}`} role="dialog" aria-label={`${md(day)} 일정`}>
        <h4>{day.slice(0, 4) !== today.slice(0, 4) && `${day.slice(0, 4)}년 `}{md(day)} ({wd(day)}){list.length > 1 && <em>{list.length}건</em>}<button className="pop-x" aria-label="닫기" onClick={() => setPick(null)}>×</button></h4>
        {list.map((c) => { const ck = checkedOf(c), d = Math.round((+utc(c.iso) - +utc(today)) / 864e5); return (
          <article key={c.kind + c.elderId} className={ck && !c.overdue ? "checked" : ""}>
            <div className="cc-w"><button onClick={() => choose(c.elderId, c)}>{nameOf(c.elderId)}</button><span className={`ck-k k${CASE_KINDS.findIndex((x) => x[0] === c.kind)}`}>{kindName(c.kind)}</span><i className={c.far === "past" ? "" : d < 0 ? "c-late" : d <= 7 ? "c-soon" : ""}>{c.far === "past" ? `${-d}일 전` : d < 0 ? `${-d}일 지남` : d === 0 ? "오늘" : `${d}일 남음`}</i></div>
            {(c.kind !== "재사정 도래" || c.far === "past") && <p>{c.todo}</p>}
            {c.note && <p className="cc-n" title={c.note}>{/대체할 수 없/.test(c.note) ? "이번엔 모니터링으로 대체 불가 (업무매뉴얼 p.70)" : c.note}</p>}
            {c.due && <p className="cc-off">원래 기한 <b>{md(c.due)}({wd(c.due)}{holiday(c.due) ? ` · ${holiday(c.due)}` : ""})</b> · 쉬는 날이라 당겼어요</p>}
            {!c.far && <div className="cc-a">{c.draft ? <button className="link" aria-expanded={draftId === c.elderId} onClick={() => { const on = draftId === c.elderId; setDraftId(on ? null : c.elderId); }}>{draftId === c.elderId ? "초안 닫기" : "재사정 초안"}</button> : <span />}
              {ck ? <span className="ck-done">확인함 {ck.date}{!c.overdue && <button className="link" onClick={() => onCheck(c, false)}>되돌리기</button>}</span> : <button className="link" onClick={() => onCheck(c, true)}>확인함</button>}</div>}
          </article>
        ); })}
      </div>;
  const lateOpen = list.some((c) => c.overdue); // 기한 지난 일정의 창은 빨간 줄 아래에

  return (
    <div className="panel board-one cb">
      <div className="ph"><h3>사례 일정</h3>
        <div className="cal-nav" role="group" aria-label="달 넘기기"><button aria-label="앞 달 보기" disabled={ym <= (yms[0] ?? ym)} onClick={() => move(-1)}>‹</button><b aria-live="polite">{ym.slice(0, 4)}년 {Number(ym.slice(5))}월</b><button aria-label="다음 달 보기" disabled={ym >= (yms.at(-1) ?? ym)} onClick={() => move(1)}>›</button>{ym !== thisYm && <button className="cal-back" onClick={() => setMonth(null)}>이번 달로</button>}</div>
        <div className="cal-f" role="group" aria-label="보고 싶은 종류">{CASE_KINDS.map(([k, name], i) => { const n = inMonth.filter((c) => c.kind === k && (ym < thisYm || !done(c))).length, has = all.some((c) => c.kind === k), on = !hide.includes(k);
          return has ? <button key={k} aria-pressed={on} className={on ? "" : "off"} onClick={() => setHide(on ? [...hide, k] : hide.filter((x) => x !== k))}><i className={`k${i}`} />{name} <b>{n}</b></button> : <span key={k}><i className={`k${i}`} />{name} <b>0</b></span>; })}</div>
      </div>
      {late.length > 0 && <div className="cal-late"><b>기한 지남 {late.filter(open).length}건</b>{late.map(pill)}{lateOpen && pop("under")}</div>}
        <div className="cal" role="group" aria-label={`${ym.slice(0, 4)}년 ${Number(ym.slice(5))}월 달력`}>
          {["월", "화", "수", "목", "금", "토", "일"].map((x) => <div key={x} className="cal-w" aria-hidden="true">{x}</div>)}
          {days.map((iso, i) => { const h = holiday(iso), full = more === iso;
            const ev0 = onDay(iso).filter((c) => !c.overdue).sort((a, b) => Number(done(a)) - Number(done(b))); // 확인한 분은 뒤로
            const did = ev0.filter((c) => c.far === "past"), ev = ev0.filter((c) => c.far !== "past"); // 이미 한 것은 이름 대신 몇 명인지만
            const show = full || ev.length <= MAX ? ev : ev.slice(0, MAX);
            const label = <>{i > 0 && !iso.endsWith("-01") && <em className="cal-mo">{Number(iso.slice(5, 7))}/</em>}{i === 0 || iso.endsWith("-01") ? md(iso) : Number(iso.slice(8))}</>; // 휴대폰 목록에서는 달도 보여요
            return (
            <div key={iso} className={`cal-d ${iso.slice(0, 7) === ym ? "" : "out"} ${isOff(iso) ? "rest" : ""} ${iso < today ? "past" : ""} ${iso === today ? "now" : ""} ${inPick(iso) ? "pick" : ""} ${ev0.length ? "" : "empty"}`}>
              <div className="cal-n">{ev0.length ? <button onClick={() => go({ day: iso })} aria-label={`${md(iso)} 일정 ${ev0.length}건 모두 보기`}>{label}</button> : <span>{label}</span>}<em className="cal-wd">({wd(iso)})</em>{iso === today && <b>오늘</b>}{h && <small>{h}</small>}</div>
              {ev0.length > 0 && <div className="cal-es">{did.length > 0 && <button className="cal-did" onClick={() => go({ day: iso })}>✓ {did.length}명</button>}{show.map(pill)}{ev.length > MAX && <button className="cal-more" aria-expanded={full} onClick={() => setMore(full ? null : iso)}>{full ? "접기" : `+${ev.length - MAX}명 더`}</button>}</div>}
              {iso === day && !lateOpen && pop(`${i % 7 > 3 ? "left" : "right"} ${i >= days.length / 2 ? "up" : ""}`)}
            </div>
          ); })}
        </div>
      <div className="cb-two">
        <section className="cb-move"><button className="cb-open" aria-haspopup="dialog" onClick={() => go({ extra: "전환" })}><span><b>돌봄군 전환 검토</b><small>일반 → 중점 · 정해진 기한은 없어요</small></span><em>{candidates.length}명</em><i aria-hidden="true">›</i></button>
          {candidates.length + decided.length > 0 && <div>{candidates.map((g) => <button key={g.elderId} onClick={() => choose(g.elderId)}>{nameOf(g.elderId).replace(/ 어르신$/, "")}</button>)}{decided.map((id) => <button key={id} className="ok" title="재사정하기로 한 분" onClick={() => choose(id)}>✓ {nameOf(id).replace(/ 어르신$/, "")}</button>)}</div>}</section>
        <section className="cb-test"><p><b>{today.slice(5) < "07-01" ? "상반기" : "하반기"} 검사 남은 분</b><small>{md(halfEnd)}까지 · {Math.round((+utc(halfEnd) - +utc(today)) / 864e5)}일 남음</small></p>
          <div>{TESTS.map((t) => <button key={t} aria-haspopup="dialog" onClick={() => go({ extra: t })}>{t}<em>{untested[t].length}명</em></button>)}</div></section>
      </div>
      {changes.length > 0 && <button className="cb-chg" onClick={() => go({ extra: "바뀜" })}>이번 주 평소 정보가 바뀐 분 <b>{changes.length}명</b></button>}

      {extra && <div className="cal-modal" onPointerDown={(e) => { if (e.target === e.currentTarget) setPick(null); }}>
      {extra && extra in untested && <section className="cb-list"><h4>하반기 {extra} 검사 남은 분 <em>{untested[extra as "우울"].length}명</em><small>7월 1일부터 검사 기록이 없는 분이에요 · 마지막 검사가 오래된 순서</small><button className="pop-x" aria-label="닫기" onClick={() => setPick(null)}>×</button></h4>
        <div className="cb-p">{[...untested[extra as "우울"]].sort((a, b) => (elder(a).tests?.[extra] ?? "").localeCompare(elder(b).tests?.[extra] ?? "")).map((id) => { const t = elder(id).tests?.[extra]; return <button key={id} onClick={() => choose(id)}><b>{nameOf(id).replace(/ 어르신$/, "")}</b><small>{t ? `${Number(t.slice(0, 4))}년 ${Number(t.slice(5, 7))}월` : "기록 없음"}</small></button>; })}</div></section>}

      {extra === "전환" && <section className="cb-list"><h4>돌봄군 전환 검토 <em>{candidates.length}명</em><small>일반 → 중점 · 매주 월요일에 새로 찾아요 · 바꿀지는 재사정하고 회의에서 정해요{demo && " · 예시는 기록 글에서 찾았어요"}</small><button className="pop-x" aria-label="닫기" onClick={() => setPick(null)}>×</button></h4>
        {candidates.length ? <div className="cb-cards">{candidates.map((g) => (
          <article key={g.elderId}><div className="cc-w"><button onClick={() => choose(g.elderId)}>{nameOf(g.elderId)}</button></div><p><b>{g.item.replace(/^P-\d+ /, "")} 나빠짐</b> · {g.date}</p><p className="muted">&ldquo;{g.phrase}&rdquo;</p>
            <div className="cc-a"><button className="link" onClick={() => onCandidate(g.elderId, "확인")}>재사정하기</button><button className="link" onClick={() => onCandidate(g.elderId, "무시")}>해당 없음</button></div></article>
        ))}</div> : <p className="muted">이번 주 전환 후보가 없어요</p>}</section>}

      {extra === "바뀜" && <section className="cb-list"><h4>이번 주 평소 정보가 바뀐 분 <em>{changes.length}명</em><button className="pop-x" aria-label="닫기" onClick={() => setPick(null)}>×</button></h4>
        <div className="cb-cards">{changes.map((x, i) => <article key={i}><div className="cc-w"><button onClick={() => choose(x.elderId)}>{nameOf(x.elderId)}</button></div><p>{x.before} → {x.after}</p><p className="muted">{x.date}</p></article>)}</div></section>}
      </div>}

      {draftId && <DraftModal name={nameOf(draftId)} onClose={() => setDraftId(null)}>{draft(elder(draftId))}</DraftModal>}

      <p className="cb-foot">재사정은 1년에 한 번 (사업안내 55쪽) · 모니터링은 일반 6개월, 중점 4개월마다 · 30일 전부터 챙겨요 (기관 설정값, 가정) · 다른 달은 한 사람당 다음 한 번, 지난 기록은 마지막 한 번만 있어요 · 쉬는 날이 기한이면 그 전 평일에 보여요 · 날짜는 더미데이터에서 계산</p>
    </div>
  );
}

/** 재사정 초안 = 화면 위 큰 창 (달력과 어르신 기록에서 같이 써요) */
export function DraftModal({ name, onClose, children }: { name: string; onClose: () => void; children: ReactNode }) {
  return <div className="cal-modal" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><div className="case-draft" role="dialog" aria-label="재사정 초안"><h4>{name} 재사정 초안 <small>면접 전에 볼 것</small><button className="ghost" onClick={onClose}>닫기</button></h4>{children}</div></div>;
}
