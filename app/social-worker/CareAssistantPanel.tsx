"use client";

import { useEffect, useRef } from "react";
import type { AgentLog } from "@/lib/types";
import { nameOf } from "@/lib/mock";

const tasks = { "01": "기록 정리", "02": "우선순위", "03": "연계 추천", 사람: "전담복지사" };
const actions = { em: "긴급 내용 확인", link: "연계 추천 확인", contact: "보호자 확인 대상 보기", rank: "순위 근거 확인", news: "소식 확인", record: "기록 보기" };
type Props = {
  entries: AgentLog[];
  working?: AgentLog;
  building: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
  target: (entry: AgentLog) => keyof typeof actions;
  onSelect: (entry: AgentLog) => void;
};

function summary(entry: AgentLog) {
  const prefix = entry.elderId ? nameOf(entry.elderId) + " · " : "";
  const text = prefix && entry.text.startsWith(prefix) ? entry.text.slice(prefix.length) : entry.text;
  return text.replace(/^메모를 정리했어요 · /, "").replace(/^지난 기록과 비교해 다시 계산 → /, "오늘의 순위 ").replace(/^지난 기록과 비교 · /, "");
}

export default function CareAssistantPanel({ entries, working, building, open, setOpen, target, onSelect }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!panel.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open, setOpen]);

  const groups = new Map<string, AgentLog[]>();
  for (const entry of entries) {
    if (entry.who === "사람") continue;
    const key = entry.elderId ? entry.elderId + "|" + entry.at : entry.id;
    const group = groups.get(key) ?? [];
    group.push(entry);
    groups.delete(key);
    groups.set(key, group);
  }
  const cards = Array.from(groups.values()).reverse();
  const latest = working ?? cards[0]?.at(-1);
  const busy = Boolean(working || building);
  return (
    <div className="care-assistant" ref={panel}>
      <button ref={trigger} type="button" className={`assistant-trigger ${busy ? "is-working" : ""}`} onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="assistant-updates">
        <span className="assistant-symbol" aria-hidden="true">✦</span>
        <span className="assistant-copy"><strong>AI 비서</strong>
          <span>{building ? "오늘의 우선순위 목록을 만들고 있어요" : latest ? `${latest.elderId ? nameOf(latest.elderId) + " · " : ""}${summary(latest)}` : "새로운 돌봄 기록을 기다리고 있어요"}</span>
        </span>
        <span className="assistant-state">{busy ? "반영 중" : "변화 보기"} <span aria-hidden="true">{open ? "▴" : "▾"}</span></span>
        {busy && <span role="progressbar" aria-label="비서 활동 반영 중" className="assistant-progress"><i /></span>}
      </button>
      {open && <section className="assistant-pop" aria-label="어르신별 변화" id="assistant-updates">
        <header><h2>어르신별 변화</h2><button type="button" onClick={() => { setOpen(false); trigger.current?.focus(); }}>닫기</button></header>
        <div className="assistant-cards">
          {cards.length === 0 && <p>새 기록이 들어오면 여기에 보여요.</p>}
          {cards.map((rows) => {
            const last = rows[rows.length - 1];
            const priority = rows.find((row) => target(row) === "em") ?? last;
            return <article key={rows[0].id} className={`assistant-card w${priority.who}`}>
              <header><strong>{last.elderId ? nameOf(last.elderId) : "전체 목록"}</strong><time>{last.at}</time></header>
              {rows.map((row) => <div key={row.id} className="assistant-fact"><span className={`who w${row.who}`}>{tasks[row.who]}</span><span>{summary(row)}</span></div>)}
              {priority.elderId && <button type="button" className="assistant-action" onClick={() => onSelect(priority)}>{actions[target(priority)]} ›</button>}
            </article>;
          })}
        </div>
      </section>}
    </div>
  );
}
