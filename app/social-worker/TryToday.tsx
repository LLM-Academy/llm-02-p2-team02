"use client";
// 류정식 시험 (채은 12/15): [오늘 확인할 점]
// 위: 주된 이유 카드 하나 (목록에 올라온 항목 · 최근 4주 몇 주 · 가장 최근 근거 원문 · AI 분류 표시 · [주별 근거 보기] → 기록 탭 그 항목 칩)
// 그 아래 (혜림 12/16): 제목 줄 오른쪽 끝에 [연계 추천] → 최근 2주 기록 캐러셀 (한 장에 2건, 원문 그대로 + 근거에 형광펜) → 왼쪽 함께 볼 변화 | 오른쪽 아직 안 끝난 일
// 2주는 "화면 보기 기간"(팀 결정)이고 사업안내·인터뷰 숫자가 아니에요. 지난 [검토 완료] 날짜까지의 기록은 흐리게 "검토함".
import { useRef, useState, type ReactNode } from "react";
import { IconCall, IconVisit } from "@/components/icons";
import { daysSince, itemMarks, worseWeeks, TRY_WORSE } from "@/lib/mock";
import type { Elder, Feedback, LinkRec, VisitRecord } from "@/lib/types";

type Todo = { k: string; label: string; text: string; src: string; go: "ask" | "link"; topic?: string };
const PER = 2; // 캐러셀 한 장에 보여 줄 기록 수
const SPAN = 13; // 오늘 포함 14일 (12/2~12/15, 직접 계산)
const NAME: Record<string, string> = { 식사량: "식사", "복약·음주": "복약·음주", "가족·사회관계": "사회관계", "기분·정서": "기분·정서" };
const ICON: Record<string, string> = { 식사량: "🍴", "복약·음주": "💊", "가족·사회관계": "👥", "기분·정서": "💬" };
const clean = (q: string) => q.replace(/["“”]/g, "");

export default function TryToday({ e, main, back, reviewed, fb, requests, onGo, onWeeks, next, doneTodos, onCheck }: {
  e: Elder; main?: string; back?: string; reviewed?: string; fb?: Feedback;
  requests: { topic: string; date: string }[]; onGo: (k: "ask" | "link", topic?: string) => void; doneTodos: string[]; onCheck: (k: string) => void; onWeeks: (item: string) => void; next?: ReactNode; // next = 오른쪽 칸 맨 아래 [연계 추천]
}) {
  const car = useRef<HTMLDivElement>(null), [page, setPage] = useState(0); // 최근 2주 기록 캐러셀
  const marks = itemMarks(e).filter((m) => m.dir !== "괜찮음");
  const weeks = Object.entries(worseWeeks(e)).sort((a, b) => b[1].n - a[1].n);
  const top = main && weeks.some(([k]) => k === main) ? main : weeks[0]?.[0];
  const topN = Math.min(weeks.find(([k]) => k === top)?.[1].n ?? 0, 4);
  const topEv = marks.filter((m) => m.item === top && daysSince(m.r.date) <= 27).at(-1);
  // 미완료 확인: 답 기다리는 확인 요청 · 다음 방문 때 확인할 일 · 연계 뒤에도 나빠짐이 이어짐
  const live = (e.links ?? []).filter((l: LinkRec) => l.state === "진행");
  const todos: Todo[] = [
    ...requests.map((q) => ({ k: `q${q.topic}${q.date}`, label: "확인 요청", text: `${q.topic} 답 기다림`, src: `${q.date} 보냄`, go: "ask" as const, topic: q.topic })),
    ...(e.visitTodos ?? []).map((t) => ({ k: `v${t.date}${t.text}`, label: "다음 방문", text: t.text, src: `${t.date} 기록`, go: "ask" as const })),
    // 채은 12/15 "값이 올라왔다고 가정하고": 생활지원사가 12/10 메모("약 나흘 치 남음")에서 다음 방문 확인을 남겼다고 가정한 한 건 (시연용)
    ...(!e.marks && !(e.visitTodos ?? []).length ? [{ k: "demo", label: "다음 방문", text: "약이 며칠 치 남았는지 다시 확인", src: "12/10 기록 · “약 나흘 치 남음” · 가정", go: "ask" as const, topic: "복약·음주" }] : []),
    ...live.flatMap((l) => { const after = marks.filter((m) => daysSince(m.r.date) < daysSince(l.date)); return after.length ? [{ k: `l${l.date}`, label: "연계 중", text: `${l.org ?? l.kind} 연계 뒤에도 나빠짐 기록`, src: `${l.date} 연계 · ${[...new Set(after.map((m) => m.item))].join("·")}`, go: "link" as const }] : []; }),
  ];
  const keyOf = (t: Todo) => `${e.id}|${t.k}`, isDone = (t: Todo) => doneTodos.includes(keyOf(t));
  // 최근 2주: 기록 한 건 = 한 줄 (원문 조각 그대로 + 항목 칩)
  const recs = [...new Set(marks.filter((m) => daysSince(m.r.date) <= SPAN).map((m) => m.r))].reverse();
  const isNew = (r: VisitRecord) => !reviewed || daysSince(r.date) < daysSince(reviewed) || (r.date === reviewed && Boolean(r.time) && (!fb?.at || r.time! >= fb.at));
  const fresh = recs.filter(isNew);
  const slides = recs.flatMap((_, i) => (i % PER ? [] : [recs.slice(i, i + PER)])), at = Math.min(page, slides.length - 1);
  const turn = (i: number) => {
    const el = car.current, to = el?.children[i] as HTMLElement | undefined; if (!el || !to) return;
    el.scrollTo({ left: to.offsetLeft - (el.children[0] as HTMLElement).offsetLeft, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  // 메모 원문에서 근거가 된 말만 칠해요
  const paint = (r: VisitRecord) => {
    const ms = marks.filter((m) => m.r === r && m.quote !== r.text).map((m) => ({ q: m.quote, i: r.text.indexOf(m.quote) })).filter((m) => m.i >= 0).sort((a, b) => a.i - b.i);
    const out: ReactNode[] = []; let end = 0;
    ms.forEach((m, k) => { if (m.i < end) return; out.push(r.text.slice(end, m.i), <mark key={k} className="tn-bad">{m.q}</mark>); end = m.i + m.q.length; });
    out.push(r.text.slice(end)); return out;
  };
  const card = (r: VisitRecord) => {
    const ms = marks.filter((m) => m.r === r), old = Boolean(reviewed) && !isNew(r);
    const worse = (it: string) => (r.text === TRY_WORSE && it === "식사량") || ms.some((m) => m.item === it && m.extra.includes("더"));
    return (
      <article key={`${r.date}${r.time ?? ""}${r.text.slice(0, 8)}`} className={old ? "tc-old" : ""}>
        <header>{r.way && <span className={`tn-way ${r.way === "전화" ? "call" : "visit"}`} role="img" aria-label={r.way} title={r.way}>{r.way === "전화" ? <IconCall /> : <IconVisit />}</span>}<b>{r.date}</b>
          <span className="tt-tags">{[...new Set(ms.map((m) => m.item))].map((it) => <i key={it} className={worse(it) ? "more" : ""}>{NAME[it] ?? it}{worse(it) ? " 더 나빠짐" : ""}</i>)}{ms.some((m) => m.extra.includes("확인")) && <i className="tt-chk">확인 필요</i>}{old && <small>검토함</small>}</span></header>
        <p>{paint(r)}</p>
      </article>
    );
  };
  return (
    <div className="tt">
      {top && <div className="tt-main">
        <span className="tt-ic" aria-hidden="true">{ICON[top] ?? "•"}</span>
        <div><h3>{NAME[top] ?? top} 변화를 확인해 주세요 <span className="tt-wk">최근 4주 중 {topN}주</span>{back && <span className="tt-back">● {back} 검토 뒤 다시 올라왔어요</span>}</h3>
          {topEv && <p>{topEv.r.date} {topEv.r.way ?? ""} 기록: “{clean(topEv.quote !== topEv.r.text ? topEv.quote : topEv.r.text)}” <span className="tt-ai"><i className="ai-tag">AI</i> 분류 · 담당자 확인 필요</span></p>}</div>
        <button className="tt-weeks" onClick={() => onWeeks(top)}>주별 근거 보기 ›</button>
      </div>}
      <div className="tt-hd">
        <h4>최근 2주 기록 · {recs.length}건 <small>{reviewed ? (fresh.length ? `${reviewed} 검토 뒤 새로 ${fresh.length}건` : `${reviewed} 검토 뒤 새 기록 없음`) : `최근 ${SPAN}일`}{!e.marks && " · 임시 태그"}</small></h4>
        {slides.length > 1 && <div className="tc-nav"><button aria-label="앞 기록" disabled={at === 0} onClick={() => turn(at - 1)}>‹</button><span aria-live="polite">{at + 1} / {slides.length}</span><button aria-label="다음 기록" disabled={at === slides.length - 1} onClick={() => turn(at + 1)}>›</button></div>}
        {next}
      </div>
      {recs.length ? <section className="tc" aria-label="최근 2주 기록 넘겨 보기">
        <div className="tc-in" ref={car} tabIndex={0} onScroll={(ev) => setPage(Math.round(ev.currentTarget.scrollLeft / ev.currentTarget.clientWidth))}>{slides.map((s, i) => <div key={i} className="tc-s">{s.map(card)}</div>)}</div>
        {slides.length > 1 && <div className="tc-dots">{slides.map((_, i) => <button key={i} className={i === at ? "on" : ""} aria-label={`${i + 1}번째 장`} aria-current={i === at} onClick={() => turn(i)} />)}</div>}
      </section> : <p className="muted">최근 2주에 나빠진 기록이 없어요</p>}
      <div className="tt-two">
        <section className="tt-box"><h4>함께 볼 변화 <small>최근 4주</small></h4>
          {weeks.filter(([k]) => k !== top).length ? <ul className="tt-oth">{weeks.filter(([k]) => k !== top).map(([k, x]) => <li key={k}><button onClick={() => onWeeks(k)}><i>{NAME[k] ?? k}</i><u aria-hidden="true"><s style={{ width: `${Math.min(x.n, 4) * 25}%` }} /></u><span>4주 중 {Math.min(x.n, 4)}주 ›</span></button></li>)}</ul>
            : <p className="muted">없어요</p>}</section>
        {/* 체크 상자 카드 (혜림 12/16): 직접 확인한 일은 체크, [확인하기]는 확인 요청 창을 펼쳐요 */}
        <section className="tk"><h4>아직 안 끝난 일 <small>{todos.filter((t) => !isDone(t)).length}건</small></h4>
          <div className="tk-in">{todos.length ? <ul>{todos.map((t) => <li key={t.k} className={isDone(t) ? "tk-ok" : ""}>
            <label><input type="checkbox" checked={isDone(t)} onChange={() => onCheck(keyOf(t))} /><span><b>{t.text}</b><small>{t.label} · {t.src}</small></span></label>
            {!isDone(t) && <button className="btn sm" onClick={() => onGo(t.go, t.topic)}>확인하기</button>}</li>)}</ul>
            : <p className="muted">남은 일이 없어요</p>}</div></section>
      </div>
    </div>
  );
}
