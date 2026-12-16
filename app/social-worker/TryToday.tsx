"use client";
// [오늘 확인할 점]: 류정식 어르신에게 먼저 해 본 화면(채은 12/15)을 모든 어르신이 같이 써요 (혜림 12/16)
// 위: 주된 이유 카드 하나 (목록에 올라온 항목 · 가장 최근 근거 원문 · AI 분류 표시 · [주별 근거 보기] → 기록 탭 그 항목 칩)
// 그 아래 (혜림 12/16): 최근 2주 기록 캐러셀 (한 장에 2건, 원문 그대로 + 근거에 형광펜) → 왼쪽 함께 볼 변화 | 오른쪽 아직 안 끝난 일
// 2주는 "화면 보기 기간"(팀 결정)이고 사업안내·인터뷰 숫자가 아니에요. 지난 [검토 완료] 날짜까지의 기록은 흐리게 "검토함".
import { useRef, useState, type ReactNode } from "react";
import { IconCall, IconVisit } from "@/components/icons";
import { daysSince, itemMarks, worseWeeks, TRY_WORSE } from "@/lib/mock";
import type { Elder, Feedback, LinkRec, VisitRecord } from "@/lib/types";

type Todo = { k: string; label: string; text: string; src: string; go: "ask" | "link"; topic?: string };
const DEMO_TODO = "E-232"; // 시연용으로 가정한 할 일이 있는 분 (류정식 어르신). 다른 분에게는 실제로 있는 것만 보여 줘요
const PER = 2; // 캐러셀 한 장에 보여 줄 기록 수 (모자라면 빈 칸을 둬서 카드 크기가 늘 같아요)
const TAGS = 3; // 카드에 보여 줄 이름표 수. 나머지는 +n
const SPAN = 13; // 오늘 포함 14일 (12/2~12/15, 직접 계산)
const NAME: Record<string, string> = { 식사량: "식사", "복약·음주": "복약·음주", "가족·사회관계": "사회관계", "기분·정서": "기분·정서" };
const ICON: Record<string, string> = { 식사량: "🍴", "복약·음주": "💊", "가족·사회관계": "👥", "기분·정서": "💬", "기억·인지": "🧠", "거동·낙상": "🚶", "통증·질병": "🩺", "식사기능·치아": "🦷", "위생·일상생활": "🧼", "주거·안전": "🏠", "경제·생활여건": "👛" };
const HIDE = ["자기방임 의심"]; // 이 낱말은 화면에 안 써요. "확인 필요"로만 보여 줘요 (채은 12/14)
const SHOW = 3; // "함께 볼 변화"에 먼저 보여 줄 수. 나머지는 [더 보기]
// 태그가 없는 기록은 메모 전체가 근거라서, 식사 이야기가 있는 문장 하나만 골라 원문 그대로 보여 줘요
const pickLine = (t: string) => { const s = t.split(/(?<=[.?!])\s+/); return s.find((x) => /밥|식사|끼니|점심|아침|저녁|반찬|드시|드셨|드심|죽|국/.test(x)) ?? s[0]; };
const clean = (q: string) => q.replace(/["“”]/g, "");

export default function TryToday({ e, main, back, reviewed, fb, requests, onGo, onWeeks, doneTodos, onCheck }: {
  e: Elder; main?: string; back?: string; reviewed?: string; fb?: Feedback;
  requests: { topic: string; date: string }[]; onGo: (k: "ask" | "link", topic?: string) => void; doneTodos: string[]; onCheck: (k: string) => void; onWeeks: (item: string) => void;
}) {
  const car = useRef<HTMLDivElement>(null), [page, setPage] = useState(0), [all, setAll] = useState(false); // 최근 2주 기록 캐러셀
  const marks = itemMarks(e).filter((m) => m.dir !== "괜찮음"), bad = marks.filter((m) => m.dir === "나빠짐");
  const weeks = Object.entries(worseWeeks(e)).sort((a, b) => b[1].n - a[1].n);
  const top = main && weeks.some(([k]) => k === main) ? main : weeks[0]?.[0];
  const topEv = bad.filter((m) => m.item === top && daysSince(m.r.date) <= 27).at(-1);
  // 미완료 확인: 답 기다리는 확인 요청 · 다음 방문 때 확인할 일 · 연계 뒤에도 나빠짐이 이어짐
  const live = (e.links ?? []).filter((l: LinkRec) => l.state === "진행");
  const todos: Todo[] = [
    ...requests.map((q) => ({ k: `q${q.topic}${q.date}`, label: "확인 요청", text: `${q.topic} 답 기다림`, src: `${q.date} 보냄`, go: "ask" as const, topic: q.topic })),
    ...(e.visitTodos ?? []).map((t) => ({ k: `v${t.date}${t.text}`, label: "다음 방문", text: t.text, src: `${t.date} 기록`, go: "ask" as const })),
    // 채은 12/15 "값이 올라왔다고 가정하고": 생활지원사가 12/10 메모("약 나흘 치 남음")에서 다음 방문 확인을 남겼다고 가정한 한 건 (시연용)
    ...(e.id === DEMO_TODO && !e.marks && !(e.visitTodos ?? []).length ? [{ k: "demo", label: "다음 방문", text: "약이 며칠 치 남았는지 다시 확인", src: "12/10 기록 · “약 나흘 치 남음” · 가정", go: "ask" as const, topic: "복약·음주" }] : []),
    ...live.flatMap((l) => { const after = bad.filter((m) => daysSince(m.r.date) < daysSince(l.date)); return after.length ? [{ k: `l${l.date}`, label: "연계 중", text: `${l.org ?? l.kind} 연계 뒤에도 나빠짐 기록`, src: `${l.date} 연계 · ${[...new Set(after.map((m) => m.item))].join("·")}`, go: "link" as const }] : []; }),
  ];
  const others = weeks.filter(([k]) => k !== top);
  const keyOf = (t: Todo) => `${e.id}|${t.k}`, isDone = (t: Todo) => doneTodos.includes(keyOf(t));
  // 최근 2주: 기록 한 건 = 한 줄 (원문 조각 그대로 + 항목 칩)
  const recs = [...new Set(marks.filter((m) => daysSince(m.r.date) <= SPAN).map((m) => m.r))].reverse();
  const isNew = (r: VisitRecord) => !reviewed || daysSince(r.date) < daysSince(reviewed) || (r.date === reviewed && Boolean(r.time) && (!fb?.at || r.time! >= fb.at));
  const fresh = recs.filter(isNew);
  const slides = recs.length ? recs.flatMap((_, i) => (i % PER ? [] : [recs.slice(i, i + PER)])) : [[]], at = Math.min(page, slides.length - 1);
  const turn = (i: number) => {
    const el = car.current, to = el?.children[i] as HTMLElement | undefined; if (!el || !to) return;
    el.scrollTo({ left: to.offsetLeft - (el.children[0] as HTMLElement).offsetLeft, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  // 메모 원문에서 근거가 된 말만 칠해요
  const paint = (r: VisitRecord) => {
    const ms = marks.filter((m) => m.r === r && m.quote !== r.text).map((m) => ({ q: m.quote, good: m.dir === "좋아짐", i: r.text.indexOf(m.quote) })).filter((m) => m.i >= 0).sort((a, b) => a.i - b.i);
    const out: ReactNode[] = []; let end = 0;
    ms.forEach((m, k) => { if (m.i < end) return; out.push(r.text.slice(end, m.i), <mark key={k} className={m.good ? "tn-good" : "tn-bad"}>{m.q}</mark>); end = m.i + m.q.length; });
    out.push(r.text.slice(end)); return out;
  };
  const card = (r: VisitRecord) => {
    const ms = marks.filter((m) => m.r === r), old = Boolean(reviewed) && !isNew(r);
    const worse = (it: string) => (r.text === TRY_WORSE && it === "식사량") || ms.some((m) => m.item === it && m.extra.includes("더"));
    const items = [...new Set(ms.map((m) => m.item))].filter((it) => !HIDE.includes(it)), chk = ms.some((m) => m.extra.includes("확인"));
    const names = [...(chk ? ["확인 필요"] : []), ...items.map((it) => NAME[it] ?? it)];
    const chips = [...(chk ? [<i key="chk" className="tt-chk">확인 필요</i>] : []), ...items.map((it) => { const good = ms.every((m) => m.item !== it || m.dir === "좋아짐"); return <i key={it} className={good ? "good" : worse(it) ? "more" : ""}>{NAME[it] ?? it}{good ? " 좋아짐" : worse(it) ? " 더 나빠짐" : ""}</i>; })];
    return (
      <article key={`${r.date}${r.time ?? ""}${r.text.slice(0, 8)}`} className={old ? "tc-old" : ""}>
        <header>{r.way && <span className={`tn-way ${r.way === "전화" ? "call" : "visit"}`} role="img" aria-label={r.way} title={r.way}>{r.way === "전화" ? <IconCall /> : <IconVisit />}</span>}<b>{r.date}</b>
          {old && <small>검토함</small>}</header>
        <div className="tt-tags">{chips.slice(0, TAGS)}{chips.length > TAGS && <small title={names.slice(TAGS).join(", ")}>+{chips.length - TAGS}</small>}</div>
        <p>{paint(r)}</p>
      </article>
    );
  };
  return (
    <div className="tt">
      {top && <div className="tt-main">
        <span className="tt-ic" aria-hidden="true">{ICON[top] ?? "•"}</span>
        <div><h3>{NAME[top] ?? top} 변화를 확인해 주세요{back && <span className="tt-back">● {back} 검토 뒤 다시 올라왔어요</span>}</h3>
          {topEv && <p><span className="tt-q" title={topEv.r.text}>{topEv.r.date} {topEv.r.way ?? ""} 기록: “{clean(topEv.quote !== topEv.r.text ? topEv.quote : pickLine(topEv.r.text))}”</span> <span className="tt-ai"><i className="ai-tag">AI</i> 분류 · 담당자 확인 필요</span></p>}</div>
        <button className="tt-weeks" onClick={() => onWeeks(top)}>주별 근거 보기 ›</button>
      </div>}
      <div className="tt-hd">
        <h4>최근 2주 기록 · {recs.length}건 <small>{reviewed ? (fresh.length ? `${reviewed} 검토 뒤 새로 ${fresh.length}건` : `${reviewed} 검토 뒤 새 기록 없음`) : `최근 ${SPAN}일`}{!e.marks && " · 임시 태그"}</small></h4>
        <div className="tc-nav"><button aria-label="앞 기록" disabled={at === 0} onClick={() => turn(at - 1)}>‹</button><span aria-live="polite">{at + 1} / {slides.length}</span><button aria-label="다음 기록" disabled={at === slides.length - 1} onClick={() => turn(at + 1)}>›</button></div>
      </div>
      <section className="tc" aria-label="최근 2주 기록 넘겨 보기">
        <div className="tc-in" ref={car} tabIndex={0} onScroll={(ev) => setPage(Math.round(ev.currentTarget.scrollLeft / ev.currentTarget.clientWidth))}>{slides.map((s, i) => <div key={i} className="tc-s">{s.map(card)}{Array.from({ length: PER - s.length }, (_, k) => <div key={k} className="tc-no">{recs.length ? "최근 2주 기록은 여기까지예요" : "최근 2주에 달라진 기록이 없어요"}</div>)}</div>)}</div>
        <div className="tc-dots">{slides.map((_, i) => <button key={i} className={i === at ? "on" : ""} aria-label={`${i + 1}번째 장`} aria-current={i === at} onClick={() => turn(i)} />)}</div>
      </section>
      <div className="tt-two">
        <section className="tt-box"><h4>함께 볼 변화 <small>최근 4주</small>{others.length > SHOW && <button className="tt-more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "접기" : `${others.length - SHOW}가지 더 보기`}</button>}</h4>
          {others.length ? <ul className="tt-oth">{(all ? others : others.slice(0, SHOW)).map(([k, x]) => <li key={k}><button onClick={() => onWeeks(k)}><i>{NAME[k] ?? k}</i><u aria-hidden="true"><s style={{ width: `${Math.min(x.n, 4) * 25}%` }} /></u><span>4주 중 {Math.min(x.n, 4)}주 ›</span></button></li>)}</ul>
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
