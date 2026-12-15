"use client";
// 중지·사후관리 = 세 칸 (채은 12/14): 처리 중 / 서비스 중지 / 사후관리. 칸마다 정할 것이 달라서 나눴어요
// 동그라미: 처리 중 = 며칠째 / 중지 = 재개까지 남은 날 / 사후관리 = 종결 뒤 6개월이 끝날 때까지 남은 날
import { Fragment, useEffect, useState } from "react";
import Image from "next/image";
import { CASES, CASE_PLAN, avatarOf, daysSince, guOf, nameOf, svcOf } from "@/lib/mock";
import type { Elder, News } from "@/lib/types";
import { emergencySteps } from "@/lib/emergencyMemo";
import "./pause.css";

type Resume = { id: string; text: string } | null;
type Props = {
  news: News[]; elder: (id: string) => Elder; choose: (id: string) => void; onLink: (id: string) => void;
  emText: (emId: string) => string | undefined; // 처리 중인 분: 긴급에 올라온 메모 원문
  resume: Resume; setResume: (r: Resume) => void; onResume: (id: string, after?: string) => void;
};
const SECTIONS = [["처리 중(입원)", "처리 중", "중지할지 정해요"], ["서비스 중지", "서비스 중지", "돌아올 날을 봐요"], ["사후관리", "사후관리", "끝난 뒤 6개월 살펴요"]] as const;
const BACK = "오늘의 목록 계산에 바로 다시 들어가요";
const dateIn = (t?: string) => t?.match(/\d{1,2}\/\d{1,2}/)?.[0];

// 동그라미에 넣을 숫자. 전체 기간을 모르면 빈 동그라미에 숫자만 (짐작하지 않아요)
function clock(e: Elder): { n: string; unit: string; part: number; left?: number; until?: string; late?: boolean } {
  const svc = svcOf(e), day = dateIn(e.svcNote);
  if (svc === "처리 중(입원)") return day ? { n: String(daysSince(day) + 1), unit: "일째", part: 0 } : { n: "–", unit: "", part: 0 };
  const plan = [...CASES, ...CASE_PLAN].find((c) => c.elderId === e.id && c.kind === (svc === "사후관리" ? "사후관리 시기" : "서비스 중지 만료"));
  const end = svc === "사후관리" ? plan?.date : day;
  if (!end) return { n: "–", unit: "날짜 없음", part: 0 };
  const left = -daysSince(end), total = svc === "사후관리" ? 182 : Number(plan?.todo.match(/(\d+)일/)?.[1] ?? 0);
  return { n: String(Math.abs(left)), unit: left < 0 ? "일 지남" : "일 남음", part: total ? Math.min(1, Math.max(0, (total - left) / total)) : 0, left, until: end, late: left < 0 };
}

// 소식 글은 50자에서 잘려 있어서, 그분 기록에서 원래 메모를 찾아 전체를 보여 줘요. 못 찾으면 소식 글 그대로
const flat = (t: string) => t.replace(/\s+/g, " ").trim();
const KEY = /못 일어|주저앉|누워|넘어|쓰러|어지러|어눌|숨이|의식|다치|부어|피가|아파|못 (드|들|움직|걸)|퇴원|수술/;
function fullMemo(e: Elder, n: News, em?: string) {
  if (em) return { when: n.date, text: em };
  const [, date, head] = n.text.split(" → ")[0].match(/^(\d{1,2}\/\d{1,2}) ([\s\S]*)$/) ?? [];
  const rec = head && [...e.records].reverse().find((x) => x.date === date && flat(x.text).startsWith(flat(head.replace(/…$/, ""))));
  return rec ? { when: [rec.date, rec.time, rec.way].filter(Boolean).join(" "), text: rec.text } : { when: date ?? n.date, text: head ?? n.text };
}

export default function PauseBoard({ news, elder, choose, onLink, emText, resume, setResume, onResume }: Props) {
  const [memoOf, setMemoOf] = useState<string | null>(null); // 메모 창을 연 줄 · 이름을 눌러도 열려요 (채은 12/15)
  useEffect(() => {
    if (!memoOf) return;
    const key = (ev: KeyboardEvent) => { if (ev.key === "Escape") setMemoOf(null); };
    document.addEventListener("keydown", key); return () => document.removeEventListener("keydown", key);
  }, [memoOf]);
  const open = news.find((n) => n.id === memoOf), memo = open && fullMemo(elder(open.elderId), open, open.fromEm && emText(open.fromEm));
  const card = (n: News) => {
    const e = elder(n.elderId), svc = svcOf(e), c = clock(e), todo = n.kind === "할 일 있음", R = 42, L = 2 * Math.PI * R;
    const next = n.text.split(" → ")[1], hospital = /입원/.test(e.svcNote ?? "") || svc === "처리 중(입원)", asking = resume?.id === n.elderId;
    const why = hospital ? "입원" : (e.svcNote ?? "").split(",")[0].replace(/^~.*/, "");
    return (
      <article key={n.id} className={`pause-card ${todo ? "pause-todo" : ""} ${c.late ? "pause-late" : ""}`}>
        <div className="pause-main">
          <svg className="pause-ring" viewBox="0 0 100 100" role="img" aria-label={`${c.n}${c.unit}`}>
            <circle cx="50" cy="50" r={R} /><circle className="pause-fill" cx="50" cy="50" r={R} strokeDasharray={`${L * c.part} ${L}`} transform="rotate(-90 50 50)" />
            <text x="50" y="53" className="pause-num">{c.n}</text><text x="50" y="71" className="pause-unit">{c.unit}</text>
          </svg>
          <div className="pause-info">
            <button className="pause-who" onClick={() => setMemoOf(n.id)}><Image src={avatarOf(n.elderId)} alt="" width={34} height={34} unoptimized />{nameOf(n.elderId)}</button>
            <p>{[why, c.until ? `${c.until}까지` : svc === "처리 중(입원)" ? e.svcNote : ""].filter(Boolean).join(" · ")}</p>
            {(todo || n.missWeek) && <p className="pause-tags">{todo && <b>{svc !== "처리 중(입원)" && next ? next : "할 일 있음"}</b>}{n.missWeek && <b className="pause-miss">이번 주 연락 안 됨</b>}</p>}
          </div>
        </div>
        {/퇴원/.test(n.text) && <p className="pause-guide">통합돌봄 신청은 어르신이나 가족이 {e.dong} 행정복지센터 또는 건강보험공단 {guOf(e)} 지사에서 할 수 있어요. 신청 창구를 안내해 주세요.</p>}
        {asking ? (
          <div className="pause-form"><label htmlFor={`rs-${n.elderId}`}>퇴원 후 상황</label>
            <input id={`rs-${n.elderId}`} autoFocus maxLength={60} value={resume.text} onChange={(ev) => setResume({ id: n.elderId, text: ev.target.value })} placeholder="예: 고관절 수술 후 퇴원, 보행기 사용" />
            <small>상세 화면에만 보여요 · 비우면 &ldquo;확인 필요&rdquo;</small>
            <div><button className="pause-btn" onClick={() => setResume(null)}>취소</button><button className="pause-btn pause-go" onClick={() => onResume(n.elderId, resume.text)}>재개</button></div>
            <small>재개하면 {BACK}</small></div>
        ) : <div className="pause-acts">{svc === "사후관리" ? <button className="pause-btn" onClick={() => onLink(n.elderId)}>연계 추천 보기</button>
          : <button className={`pause-btn ${todo ? "pause-go" : ""}`} title={`서비스중으로 바꾸고, ${BACK}`} onClick={() => (hospital ? setResume({ id: n.elderId, text: "" }) : onResume(n.elderId))}>재개</button>}
          <button className="pause-btn pause-quiet" onClick={() => setMemoOf(n.id)}>메모 자세히</button></div>}
      </article>
    );
  };
  return (
    <div className="panel board-one pause" id="activity-news">
      <h3 className="pause-title">중지·사후관리</h3>
      <div className="pause-cols">{SECTIONS.map(([key, name, ask]) => { const rows = news.filter((n) => svcOf(elder(n.elderId)) === key).sort((a, b) => Number(b.kind === "할 일 있음") - Number(a.kind === "할 일 있음") || (clock(elder(a.elderId)).left ?? 999) - (clock(elder(b.elderId)).left ?? 999)); // 할 일 있는 분 먼저, 그다음 빨리 돌아오시는 순서
        return (
        <section key={key} className={`pause-col ${rows.length ? "" : "pause-empty"}`} aria-label={`${name} ${rows.length}명`}>
          <header><h4>{name}</h4><b>{rows.length}<small>명</small></b></header>
          <p className="pause-ask">{ask}</p>
          {rows.length ? rows.map(card) : <p className="pause-none">지금은 없어요</p>}
        </section>
      ); })}</div>
      {open && memo && <div className="pause-back" onPointerDown={(ev) => { if (ev.target === ev.currentTarget) setMemoOf(null); }}>
        <div className="pause-memo" role="dialog" aria-modal="true" aria-label={`${nameOf(open.elderId)} 메모`}>
          <header><Image src={avatarOf(open.elderId)} alt="" width={46} height={46} unoptimized /><div><h4>{nameOf(open.elderId)}</h4><small>{memo.when} 메모 · 생활지원사</small></div><button className="pause-rec" onClick={() => { setMemoOf(null); choose(open.elderId); }}>어르신 기록 보기</button><button autoFocus aria-label="닫기" onClick={() => setMemoOf(null)}>×</button></header>
          <ul className="pause-did">{emergencySteps(memo.text).filter((x) => x.state === "했음").map((x) => <li key={x.name}>✓ {x.name}</li>)}</ul>
          <p className="pause-note">{memo.text.split(/(?<=[.?!]["”]?)\s+/).map((t, i) => <Fragment key={i}>{i > 0 && " "}{KEY.test(t) ? <mark>{t}</mark> : t}</Fragment>)}</p>
        </div>
      </div>}
    </div>
  );
}
