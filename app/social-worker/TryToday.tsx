"use client";
// 류정식 시험 (채은 12/15): [오늘 확인할 점]
// 위: 주된 이유 카드 하나 (목록에 올라온 항목 · 최근 4주 몇 주 · 가장 최근 근거 원문 · AI 분류 표시 · [주별 근거 보기] → 기록 탭 그 항목 칩)
// 왼쪽: 최근 2주 기록 (원문 조각 그대로) / 오른쪽: 미완료 확인 + 다른 4주 반복 신호 (주된 항목은 빼서 겹치지 않게)
// 2주는 "화면 보기 기간"(팀 결정)이고 사업안내·인터뷰 숫자가 아니에요. 지난 [검토 완료] 날짜까지의 기록은 흐리게 "검토함".
import { useState } from "react";
import { daysSince, itemMarks, worseWeeks, TRY_WORSE } from "@/lib/mock";
import type { Elder, Feedback, LinkRec, VisitRecord } from "@/lib/types";

type Todo = { k: string; label: string; text: string; src: string; state: string; go?: "ask" | "link" };
const SPAN = 13; // 오늘 포함 14일 (12/2~12/15, 직접 계산)
const NAME: Record<string, string> = { 식사량: "식사", "복약·음주": "복약·음주", "가족·사회관계": "사회관계", "기분·정서": "기분·정서" };
const ICON: Record<string, string> = { 식사량: "🍴", "복약·음주": "💊", "가족·사회관계": "👥", "기분·정서": "💬" };
const clean = (q: string) => q.replace(/["“”]/g, "");

export default function TryToday({ e, main, back, reviewed, fb, requests, onGo, onWeeks }: {
  e: Elder; main?: string; back?: string; reviewed?: string; fb?: Feedback;
  requests: { topic: string; date: string }[]; onGo: (k: "ask" | "link") => void; onWeeks: (item: string) => void;
}) {
  const [more, setMore] = useState(false);
  const [full, setFull] = useState<string | null>(null); // 누르면 메모 원문 전체
  const marks = itemMarks(e).filter((m) => m.dir !== "괜찮음");
  const weeks = Object.entries(worseWeeks(e)).sort((a, b) => b[1].n - a[1].n);
  const top = main && weeks.some(([k]) => k === main) ? main : weeks[0]?.[0];
  const topN = Math.min(weeks.find(([k]) => k === top)?.[1].n ?? 0, 4);
  const topEv = marks.filter((m) => m.item === top && daysSince(m.r.date) <= 27).at(-1);
  // 미완료 확인: 답 기다리는 확인 요청 · 다음 방문 때 확인할 일 · 연계 뒤에도 나빠짐이 이어짐
  const live = (e.links ?? []).filter((l: LinkRec) => l.state === "진행");
  const todos: Todo[] = [
    ...requests.map((q) => ({ k: `q${q.topic}`, label: "확인 요청", text: `${q.topic} 답 기다림`, src: `${q.date} 보냄`, state: "답 전", go: "ask" as const })),
    ...(e.visitTodos ?? []).map((t, i) => ({ k: `v${i}`, label: "다음 방문", text: t.text, src: `${t.date} 기록`, state: "확인 전" })),
    // 채은 12/15 "값이 올라왔다고 가정하고": 생활지원사가 12/10 메모("약 나흘 치 남음")에서 다음 방문 확인을 남겼다고 가정한 한 건 (시연용)
    ...(!e.marks && !(e.visitTodos ?? []).length ? [{ k: "demo", label: "다음 방문", text: "약이 며칠 치 남았는지 다시 확인", src: "12/10 기록 · “약 나흘 치 남음” · 가정", state: "확인 전", go: "ask" as const }] : []),
    ...live.flatMap((l) => { const after = marks.filter((m) => daysSince(m.r.date) < daysSince(l.date)); return after.length ? [{ k: `l${l.date}`, label: "연계 중", text: `${l.org ?? l.kind} 연계 뒤에도 나빠짐 기록`, src: `${l.date} 연계 · ${[...new Set(after.map((m) => m.item))].join("·")}`, state: "확인 전", go: "link" as const }] : []; }),
  ];
  // 최근 2주: 기록 한 건 = 한 줄 (원문 조각 그대로 + 항목 칩)
  const recs = [...new Set(marks.filter((m) => daysSince(m.r.date) <= SPAN).map((m) => m.r))].reverse();
  const isNew = (r: VisitRecord) => !reviewed || daysSince(r.date) < daysSince(reviewed) || (r.date === reviewed && Boolean(r.time) && (!fb?.at || r.time! >= fb.at));
  const fresh = recs.filter(isNew), old = recs.filter((r) => !isNew(r));
  const shown = fresh.length ? [...fresh, ...(more ? old : [])] : old;
  const row = (r: VisitRecord) => {
    const ms = marks.filter((m) => m.r === r), k = `${r.date}${r.time ?? ""}${r.text.slice(0, 8)}`, on = full === k;
    const worse = (it: string) => (r.text === TRY_WORSE && it === "식사량") || ms.some((m) => m.item === it && m.extra.includes("더"));
    const said = [...new Set(ms.map((m) => clean(m.quote)))].filter((q) => q.length < r.text.length);
    return (
      <li key={k} className={isNew(r) || !reviewed ? "" : "tt-old"}>
        <b className="tt-d">{r.date}</b><span className="tt-way">{r.way === "전화" ? "☎" : "⌂"} {r.way ?? "기록"}</span>
        <div className="tt-said">{on || !said.length ? `“${r.text}”` : said.map((q) => `“${q}”`).join(" · ")}
          <span className="tt-tags">{[...new Set(ms.map((m) => m.item))].map((it) => <i key={it} className={worse(it) ? "more" : ""}>{NAME[it] ?? it}{worse(it) ? " 더 나빠짐" : ""}</i>)}{ms.some((m) => m.extra.includes("확인")) && <i className="tt-chk">확인 필요</i>}{reviewed && !isNew(r) && <small>검토함</small>}</span></div>
        {said.length > 0 && <button className="tt-full" aria-expanded={on} onClick={() => setFull(on ? null : k)}>{on ? "접기 ⌃" : "원문 보기 ⌄"}</button>}
      </li>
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
      <div className="tt-cols">
        <section><h4>최근 2주 기록 · {recs.length}건 <small>{reviewed ? (fresh.length ? `${reviewed} 검토 뒤 새로 ${fresh.length}건` : `${reviewed} 검토 뒤 새 기록 없음`) : `최근 ${SPAN}일`}{!e.marks && " · 임시 태그"}</small></h4>
          <ul className="tt-recs">{shown.map(row)}</ul>
          {fresh.length > 0 && old.length > 0 && <button className="tt-more" onClick={() => setMore(!more)}>{more ? "검토한 기록 접기 ⌃" : `검토한 기록 ${old.length}건 보기 ⌄`}</button>}
          {!recs.length && <p className="muted">최근 2주에 나빠진 기록이 없어요</p>}</section>
        <aside>
          <section><h4>아직 안 끝난 일 · {todos.length}건</h4>
            {todos.length ? <ul className="tt-todo">{todos.map((t) => <li key={t.k}><i>{t.label}</i><div><b>{t.text}</b><small>{t.src}</small></div>{t.go ? <button className="tt-st" onClick={() => onGo(t.go!)} title={t.go === "ask" ? "확인 요청 열기" : "연계 열기"}>{t.state} ›</button> : <span className="tt-st">{t.state}</span>}</li>)}</ul>
              : <p className="muted">남은 일이 없어요</p>}</section>
          <section><h4>함께 볼 변화 <small>최근 4주</small></h4>
            {weeks.filter(([k]) => k !== top).length ? <ul className="tt-oth">{weeks.filter(([k]) => k !== top).map(([k, x]) => <li key={k}><button onClick={() => onWeeks(k)}><i>{NAME[k] ?? k}</i><span>4주 중 {Math.min(x.n, 4)}주 ›</span></button></li>)}</ul>
              : <p className="muted">없어요</p>}</section>
        </aside>
      </div>
    </div>
  );
}
