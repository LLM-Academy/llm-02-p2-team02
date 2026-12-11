"use client";
// 전담복지사 화면 (PC). 시연 데모 v4를 옮겼어요. 기준: 정채은(B) 요구사항 버전 1 (12/11)
// A 긴급 칸 / B 오늘의 목록 / C 중지·사후관리 소식 / 일정 요약 한 줄 / D 어르신 상세 / F 연계 추천 / G 사례 일정 / E 주간 요약 / 제13호 초안
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import "../screens.css";
import TownRooms from "./TownRooms";
import * as api from "@/lib/api";
import { SERVICE, SERVICE_TIP } from "@/lib/brand";
import {
  CASES, DEMO_TODAY, ELDER_PROTECT, EMERGENCY_KINDS, FEEDBACK_WHY, MENTAL_CENTER, NEXT_ACTIONS, ORGS, PROGRAMS, STORAGE_KEY, WELFARE,
  addDays, avatarOf, daysSince, guOf, isNewcomer, lowStreak, memos, nameOf, svcOf,
} from "@/lib/mock";
import type { AgentLog, Dashboard, Elder, Emergency, EmergencyStatus, FeedbackKind, TodayItem } from "@/lib/types";
import {
  IconCalendar, IconCheck, IconGrid, IconHome, IconList, IconPhone, IconPin, IconReport, IconReset, IconRooms, IconSend, IconWarn, IconWhy,
} from "@/components/icons";
import Form13Drawer from "./Form13Drawer";
import EmergencyRegister from "./EmergencyRegister";

type Tab = "today" | "town" | "cases" | "weekly";
const STATUSES: EmergencyStatus[] = ["입원·사고 처리함", "종결", "서비스 중지", "계속+관찰 강화", "오분류"]; // B 요구사항 A (12/11, 5개)
const SUICIDE = ["자살 관련 표현", "자살 시도"];
// 비서 이름 (쉬운 말 + 원래 이름)
const WHO: Record<AgentLog["who"], [string, string]> = { "01": ["비서 1 · 기록 정리", "Agent 01"], "02": ["비서 2 · 우선순위", "Agent 02"], "03": ["비서 3 · 연계", "Agent 03"], 사람: ["전담복지사", "사람"] };
const REVEAL_MS = 900; // 새 활동 줄이 하나씩 나타나는 간격
// 왼쪽 메뉴 = 예전 탭 3개 (레이아웃: 대시보드형, 12/11)
const NAV = [["today", "오늘", IconGrid], ["town", "동네 한눈에", IconRooms], ["cases", "사례 일정", IconCalendar], ["weekly", "주간 요약", IconReport]] as const;
const scrollTo = (id: string) => setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);

export default function SocialWorkerApp() {
  const [db, setDb] = useState<Dashboard | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [tab, setTab] = useState<Tab>("today");
  const [townRoom, setTownRoom] = useState<string | null>(null); // 동네 한눈에: 마지막으로 들어간 방
  const [fromTown, setFromTown] = useState<string | null>(null); // 방에서 캐릭터를 눌러 상세로 왔을 때 그 동 이름
  const [flashKey, setFlashKey] = useState(0);
  const [sel, setSel] = useState<string | null>(null);
  const [fbOpen, setFbOpen] = useState<{ id: string; kind: FeedbackKind; why: string; note: string } | null>(null);
  const [reqOpen, setReqOpen] = useState<string | null>(null);
  const [reqNote, setReqNote] = useState("");
  const [reqError, setReqError] = useState("");
  const [acts, setActs] = useState<Record<string, boolean>>({});
  const [dtab, setDtab] = useState<"rec" | "next" | "link">("rec");
  const [prov, setProv] = useState<Record<string, string>>({});
  const [dec, setDec] = useState<Record<string, string>>({});
  const [modal, setModal] = useState<string | null>(null);
  const [draftOpen, setDraftOpen] = useState(false);
  // 2단계: 비서가 일하는 장면
  const [shown, setShown] = useState<string[]>([]); // 화면에 나타난 활동 줄 id (새 줄은 하나씩)
  const [logOpen, setLogOpen] = useState(false);
  const [alertEm, setAlertEm] = useState<string | null>(null); // 크게 알리는 긴급
  const [alarm, setAlarm] = useState(false); // 화면 테두리 빨갛게
  const [build, setBuild] = useState<{ phase: 1 | 2 | 3; found: number } | null>(null); // 아침 8시 목록 만들기 다시 보기
  const [replayKey, setReplayKey] = useState(0);
  // 3단계: [긴급 직접 등록] 창 (elderId가 있으면 상세의 [긴급으로 올리기]에서 연 것)
  const [reg, setReg] = useState<{ elderId: string | null; from: string | null } | null>(null);
  const seenRef = useRef<Set<string> | null>(null);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  // 새 활동 줄이 들어오면 하나씩 보여 주고, 생활지원사 메모로 들어온 긴급이면 마지막에 크게 알려요
  useEffect(() => {
    if (!db) return;
    const ids = db.log.map((x) => x.id);
    if (!seenRef.current) { seenRef.current = new Set(ids); setShown(ids); return; }
    const seen = seenRef.current, fresh = db.log.filter((x) => !seen.has(x.id));
    if (!fresh.length) { setShown((sh) => sh.filter((id) => ids.includes(id))); return; }
    fresh.forEach((x) => seen.add(x.id));
    fresh.forEach((x, i) => later(() => setShown((sh) => [...sh, x.id]), i * REVEAL_MS));
    const pop = fresh.find((x) => x.pop && x.em);
    if (pop) later(() => { setAlertEm(pop.em!); setAlarm(true); later(() => setAlarm(false), 3200); }, fresh.length * REVEAL_MS);
  }, [db]);

  const load = () => api.getDashboard().then((d) => { setDb(d); setLoadError(false); setSel((s) => s ?? d.today[0]?.elderId ?? d.elders[0]?.id ?? null); }).catch(() => setLoadError(true));
  // 16:9 한 화면: 1600×900에 맞춰 짠 화면을 창 크기에 맞게 통째로 키우거나 줄여요
  useEffect(() => {
    const fit = () => document.documentElement.style.setProperty("--fit", String(Math.min(1.6, Math.max(0.6, Math.min(innerWidth / 1600, innerHeight / 900)))));
    fit(); window.addEventListener("resize", fit);
    return () => { window.removeEventListener("resize", fit); document.documentElement.style.removeProperty("--fit"); };
  }, []);
  useEffect(() => {
    load();
    // 같은 브라우저의 생활지원사 화면에서 저장하면 바로 다시 읽어요 (시연용)
    const onStorage = (ev: StorageEvent) => { if (ev.key === STORAGE_KEY) load(); };
    window.addEventListener("storage", onStorage); window.addEventListener("focus", load);
    return () => { window.removeEventListener("storage", onStorage); window.removeEventListener("focus", load); };
  }, []);

  const resetDemo = async () => { timers.current.forEach(clearTimeout); seenRef.current = null; setAlertEm(null); setBuild(null); setDb(await api.resetDemo()); setSel(null); setFbOpen(null); setActs({}); setDtab("rec"); setDec({}); setTab("today"); };
  // 시연 장면: 생활지원사가 긴급 메모를 저장한 것처럼
  const simulate = async () => { setTab("today"); setDb(await api.simulateUrgent()); };

  /* ---------- 대시보드 틀: 왼쪽 메뉴 + 오른쪽 내용 ---------- */
  const shell = (content: ReactNode) => (
    <div className={`dash ${alarm ? "alarm" : ""}`}>
      <aside className="side">
        <Link href="/" className="side-brand" aria-label="처음 화면으로">
          <span className="mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round"><path d="M5 10v4M9 7v10M13 9v6M17 6v12M21 11v2" /></svg>
          </span>
          <span className="svc-name" title={SERVICE_TIP}>{SERVICE.name}</span>
        </Link>
        <span className="side-role">전담복지사</span>
        <nav className="side-nav" aria-label="전담복지사 메뉴">
          {NAV.map(([k, n, Ic]) => (
            <button key={k} className={tab === k ? "on" : ""} aria-current={tab === k ? "page" : undefined} onClick={() => setTab(k)}><Ic />{n}</button>
          ))}
        </nav>
        <hr />
        <nav className="side-nav" aria-label="다른 화면">
          <Link href="/caregiver"><IconPhone />생활지원사 화면</Link>
          <Link href="/"><IconHome />처음 화면</Link>
        </nav>
        {db && (
          <div className="side-upc">
            <div className="su-h"><b>다가오는 사례 일정</b><button onClick={() => setTab("cases")}>전체</button></div>
            {CASES.slice(0, 3).map((c) => (
              <button key={c.kind + c.elderId} className="su-row" onClick={() => choose(c.elderId)}>
                <span className="dt">{c.date}</span><span><b>{c.kind}</b><small>{nameOf(c.elderId)}</small></span>
              </button>
            ))}
            <small className="su-note">날짜는 더미예요</small>
          </div>
        )}
        <div className="side-foot">
          <div className="side-note">
            <b>시연용 가상 데이터</b>
            <span>어르신·기록·프로그램은 가상이고, AI 결과는 미리 정한 예시예요.</span>
            <button className="sim" onClick={simulate} title="생활지원사가 오늘의 목록 1위 어르신의 긴급 메모를 저장한 것처럼 해요 (시연용 글)">▶ 긴급 메모 들어오는 장면</button>
            <button onClick={resetDemo}><IconReset />시연 처음부터</button>
          </div>
        </div>
      </aside>
      <main className="dmain">
        <header className="dtop">
          <div>
            <h1 className="sr-only">전담복지사 · 오늘</h1>{/* 12/11 인사말 지움 · 화면 읽기 프로그램용 제목만 남김 */}
            <p className="muted dt-line"><b className="dt-date">{DEMO_TODAY.label}</b> 가상 날짜{db ? ` · 오늘의 목록 ${db.builtAt} 기준` : ""}</p>
          </div>
          {db && !loadError && aiTicker()}
          <div className="jlegend">
            <span className="badge brand">B 요구사항 버전 1 (12/11) 기준</span>
            <span><i className="lg-todo" />미정</span><span><span className="badge asm">가정</span>A 확인 필요</span><span><span className="dm">더미</span>가짜 정보</span>
          </div>
        </header>
        {content}
      </main>
    </div>
  );

  /* ---------- AI 비서 한 줄 + 전체 기록 ---------- */
  function aiTicker() {
    if (!db) return null;
    const vis = db.log.filter((x) => shown.includes(x.id));
    const last = vis.at(-1), busy = vis.length < db.log.length;
    return (
      <div className="ai-bar">
        <button className={`ai-tick ${busy ? "busy" : ""}`} onClick={() => setLogOpen(!logOpen)} aria-expanded={logOpen} title="비서들이 한 일 전체 보기">
          <span className="ai-dot" aria-hidden="true" /><b>AI 비서 {busy ? "일하는 중" : "지금"}</b>
          {last && <span key={last.id} className="ai-line"><span className={`who w${last.who}`}>{WHO[last.who][0]}</span><span className="tx">{last.at} · {last.text}</span></span>}
          <span className="more">기록 {vis.length} ▾</span>
        </button>
        {logOpen && (
          <div className="ai-log" role="dialog" aria-label="비서 활동 기록">
            <div className="ai-log-h"><b>오늘 비서들이 한 일</b><span className="muted">새것이 위 · 시연은 예시 결과예요 · 결정은 전담복지사가 해요</span><button className="link" onClick={() => setLogOpen(false)}>닫기</button></div>
            <div className="ai-legend">{(["01", "02", "03"] as const).map((k) => <span key={k}><span className={`who w${k}`}>{WHO[k][0]}</span>{WHO[k][1]}</span>)}</div>
            <ol className="cscroll">{[...vis].reverse().map((x) => (
              <li key={x.id}><span className="t">{x.at}</span><span className={`who w${x.who}`}>{WHO[x.who][0]}</span>
                {x.elderId ? <button className="tx" onClick={() => { choose(x.elderId!); setLogOpen(false); }}>{x.text}</button> : <span className="tx">{x.text}</span>}</li>
            ))}</ol>
          </div>
        )}
      </div>
    );
  }

  if (loadError) return shell(
    <div className="panel"><b>화면을 불러오지 못했어요</b><span className="muted">인터넷 연결을 확인해 주세요. 새로 들어온 긴급이 안 보일 수 있어요.</span>
      <button className="btn sm pri" style={{ alignSelf: "flex-start" }} onClick={load}>다시 불러오기</button></div>
  );
  if (!db) return shell(<div className="panel"><div className="loading"><div className="spin" /><span className="muted">오늘의 목록과 긴급을 불러오고 있어요</span></div></div>);

  const byId = (id: string) => db.elders.find((x) => x.id === id)!;
  const choose = (id: string) => { setSel(id); setReqOpen(null); setReqError(""); setDtab("rec"); setTab("today"); setFromTown(null); };
  // 동네 한눈에 방에서 캐릭터를 누르면: 오늘 화면 상세로 가고, 상세 칸이 잠깐 깜빡이며, "방으로 돌아가기" 버튼이 생겨요
  const chooseFromTown = (id: string, dong: string) => { choose(id); setTownRoom(dong); setFromTown(dong); setFlashKey((k) => k + 1); };
  const emSet = async (em: Emergency, status: EmergencyStatus | null) => {
    const d = await api.setEmergencyStatus(em.id, status); setDb(d);
    if (d.emergencies.find((z) => z.id === em.id)?.form13 && status && status !== "오분류") setModal(em.id);
  };

  /* ---------- A. 긴급 칸 ---------- */
  const live = db.emergencies.filter((x) => x.status !== "오분류").length;
  const emCard = (x: Emergency) => {
    const e = byId(x.elderId), day = x.at.split(" ")[0];
    if (x.status === "오분류") return (
      <div key={x.id} className="em-mini">오분류로 표시함 · {x.type} · {nameOf(x.elderId)} · {x.at}<button className="link" onClick={() => emSet(x, null)}>되돌리기</button></div>
    );
    return (
      <article key={x.id} className={`em-card em-c ${x.status ? "" : "em-blink"}`} aria-label={`긴급 ${x.type} ${nameOf(x.elderId)}`}>
        <div className="em-top">
          <span className="em-type">⚠ {x.type}</span>
          <button className="em-who" onClick={() => choose(x.elderId)}>{nameOf(x.elderId)}</button>
          <span className="muted">{x.at} · 생활지원사 {e.worker}</span>
          {x.registrar && <span className="badge reg-b" title={`등록한 사람 ${x.registrar}`}>전담사 등록</span>}
          {x.isNew && <span className="badge attn">방금 들어옴</span>}
        </div>
        <Image className="pf" src={avatarOf(x.elderId)} alt="" width={44} height={44} unoptimized />
        {x.registrar ? <p className="em-quote" title="근거: 전화 보고">{x.text}</p> : <p className="em-quote" title="생활지원사 기록 원문">&ldquo;{x.text}&rdquo;</p>}
        <div className="due"><span title="유선 보고 기한 (1일)">유선 {addDays(day, 1)}까지</span><span title="서류 보고 기한 (3일)">서류 {addDays(day, 3)}까지</span></div>
        {guide(x, e)}
        {x.status ? (
          <div className="em-acts">
            <span className="badge gray">처리: {x.status} · {x.decidedAt}</span>
            {x.form13 && (x.checked ? <span className="badge ok" title="제출은 직접 해요">✓ 제13호 확인함</span> : <span className="badge brand">제13호 초안 만들어짐</span>)}
            {x.form13 && <button className="emb pri" onClick={() => setModal(x.id)}>제13호 초안 {x.checked ? "다시 보기" : "확인·수정"} ▸</button>}
            <button className="link" onClick={() => emSet(x, null)}>처리 바꾸기</button>
          </div>
        ) : (
          <div className="em-acts" title="고르면 서식 제13호(특이사항 보고) 초안이 만들어져요 · 오분류는 접혀요">
            <span className="em-lab2">처리 결과</span>
            {STATUSES.map((s) => <button key={s} className={`emb ${s === "오분류" ? "alt" : ""}`} onClick={() => emSet(x, s)}>{s}</button>)}
          </div>
        )}
      </article>
    );
  };
  // 종류별 안내 줄 (B 요구사항 A): 신고 순서는 모든 카드, 학대 의심·자살 관련은 번호와 관할 기관을 더해요
  const guide = (x: Emergency, e: Elder) => {
    const gu = guOf(e);
    if (x.type === "학대 의심") {
      const ag = ELDER_PROTECT[gu];
      return (
        <div className="em-guide">
          <span><b className="g-warn">판정은 노인보호전문기관이 해요</b>{x.compared && <> · 지난 기록({x.compared})과 비교 · 큰소리가 반복됐어요</>}</span>
          <span title={ag ? `${ag.name} ${ag.tel} · ${ag.addr}` : undefined}><b className="g-call">신고 1577-1389 · 위급하면 112·119</b>{ag && <> · 관할 {ag.name} {ag.tel} · {ag.addr}</>}</span>
          <span className="g-row">
            {x.reportedAt ? <span className="badge ok">신고함 · {x.reportedBy} · {x.reportedAt}</span> : <span className="badge gray">신고 기록 없음</span>}
            <button className="link" onClick={async () => setDb(await api.reportEmergency(x.id))}>{x.reportedAt ? "신고 기록 지우기" : "신고함"}</button>
          </span>
        </div>
      );
    }
    if (SUICIDE.includes(x.type)) {
      const mc = MENTAL_CENTER[gu];
      return (
        <div className="em-guide">
          <span title={mc ? `${mc.name} ${mc.tel} · ${mc.addr}` : undefined}><b className="g-call">상담 1577-0199 · 위급하면 119·112</b>{mc && <> · {mc.name} {mc.tel} · {mc.addr}</>}</span>
          <span>M-5 자살생각: {e.m5 ?? "선정조사 기록 없음"} · {e.special ? "특화지원 받는 중" : "특화지원 대상인지 검토해 보세요"}</span>
        </div>
      );
    }
    return <div className="em-guide"><span>신고 순서 · 생활지원사 119·112 → 기관 유선 보고 → 보호자 연락</span></div>;
  };

  /* ---------- B. 오늘의 목록 ---------- */
  const liRow = (x: TodayItem) => {
    const f = db.feedback[x.elderId], e = byId(x.elderId);
    const delta = x.yesterdayRank == null ? <span className="delta new">● 오늘 새로 들어옴</span>
      : x.yesterdayRank > x.rank ? <span className="delta up">▲ 어제 {x.yesterdayRank}위 → {x.rank}위</span>
      : x.yesterdayRank < x.rank ? <span className="delta">▼ 어제 {x.yesterdayRank}위 → {x.rank}위</span>
      : <span className="delta">어제와 같음</span>;
    let bottom;
    if (f) bottom = (
      <div className="fbd"><span className={`badge ${f.kind === "확인" ? "ok" : f.kind === "무시" ? "gray" : "brand"}`}>{f.date} {f.kind}{f.why ? ` · ${f.why}` : ""}{f.note ? ` · ${f.note}` : ""}</span>
        <button className="link" onClick={async () => setDb(await api.sendFeedback(x.elderId, null))}>되돌리기</button></div>
    );
    else if (fbOpen?.id === x.elderId) bottom = (
      <div className="fbbox"><div className="lab">{fbOpen.kind} 이유 · 고르고, 필요하면 짧게 적어요</div>
        <div className="chips">{FEEDBACK_WHY.map((w) => <button key={w} className={`chip sm ${fbOpen.why === w ? "on" : ""}`} onClick={() => setFbOpen({ ...fbOpen, why: fbOpen.why === w ? "" : w })}>{w}</button>)}</div>
        <input maxLength={60} placeholder="짧게 더 적기 (선택)" value={fbOpen.note} onChange={(ev) => setFbOpen({ ...fbOpen, note: ev.target.value })} aria-label="피드백 메모" />
        <div className="fbacts"><button className="ghost" onClick={() => setFbOpen(null)}>취소</button>
          <button className="btn sm pri" onClick={async () => { setDb(await api.sendFeedback(fbOpen.id, { kind: fbOpen.kind, date: DEMO_TODAY.md, why: fbOpen.why, note: fbOpen.note.trim() })); setFbOpen(null); }}>{fbOpen.kind} 저장</button></div></div>
    );
    else bottom = (
      <div className="fb">
        <button onClick={async () => setDb(await api.sendFeedback(x.elderId, { kind: "확인", date: DEMO_TODAY.md }))}>확인</button>
        <button onClick={() => setFbOpen({ id: x.elderId, kind: "수정", why: "", note: "" })}>수정</button>
        <button onClick={() => setFbOpen({ id: x.elderId, kind: "무시", why: "", note: "" })}>무시</button>
      </div>
    );
    return (
      <div key={x.elderId} className={`li ${sel === x.elderId ? "on" : ""} ${f && f.kind !== "수정" ? "dim" : ""}`}>
        <button className="li-main" onClick={() => choose(x.elderId)}>
          <span className="li-side"><span className="rk">{x.rank}</span><Image className="pf" src={avatarOf(x.elderId)} alt="" width={48} height={48} unoptimized /></span>
          <span className="li-c">
          <span className="t1"><b>{nameOf(x.elderId)}</b>{isNewcomer(e) && <span className="tag-new" title="새 대상자 · 평소 기록이 적어요">새</span>}{e.group === "중점" && <span className="tag-focus" title="중점돌봄군">중점</span>}<span className="score" title="점수 계산 방식은 2단계에서 정해요">점수 미정</span><span className="t2">{delta}</span></span>
          <span className="why"><IconWhy /><span>{x.reason}</span></span>
          <span className="ev">근거 · {x.evidence}</span></span></button>
        {bottom}
      </div>
    );
  };
  // 서비스중인 분만 (처리 중(입원)·중지·사후관리는 소식 칸으로)
  const inList = db.today.filter((x) => svcOf(byId(x.elderId)) === "서비스중");
  const active = inList.filter((x) => !db.feedback[x.elderId] || db.feedback[x.elderId].kind === "수정");
  const done = inList.filter((x) => db.feedback[x.elderId] && db.feedback[x.elderId].kind !== "수정");
  // 맨 위 고정: 연락 안 됨 2회 (1시간 뒤 다시 시도도 실패)
  const ncRow = (n: Dashboard["noContact"][number]) => (
    <div key={`nc-${n.elderId}`} className={`li nc ${sel === n.elderId ? "on" : ""} ${n.done ? "dim" : ""}`}>
      <button className="li-main" onClick={() => choose(n.elderId)}>
        <span className="li-side"><span className="rk nc-rk">!</span><Image className="pf" src={avatarOf(n.elderId)} alt="" width={48} height={48} unoptimized /></span>
        <span className="li-c">
          <span className="t1"><b>{nameOf(n.elderId)}</b>{byId(n.elderId).group === "중점" && <span className="tag-focus">중점</span>}<span className="nc-lab">연락 안 됨 {n.tries.length}회 · 보호자 확인 필요</span></span>
          <span className="ev">{n.tries.map((t, i) => `${t} ${i ? "다시 걸었는데 안 받음" : "전화 안 받음"}`).join(" → ")} · 다시 걸기 간격 1시간 (기관 설정값)</span></span></button>
      {n.done ? (
        <div className="fbd"><span className="badge gray">{n.done}</span><button className="link" onClick={async () => setDb(await api.settleNoContact(n.elderId, null))}>되돌리기</button></div>
      ) : (
        <div className="fb"><button onClick={async () => setDb(await api.settleNoContact(n.elderId, "확인함"))}>보호자·이웃 확인함</button>
          <button className="nc-up" onClick={async () => setDb(await api.settleNoContact(n.elderId, "연락 두절"))}>그래도 안 됨 → 긴급 &ldquo;연락 두절&rdquo;</button></div>
      )}
    </div>
  );
  // 아침 8시 목록 만들기 다시 보기: ① 기록 읽기 → ② 평소와 비교해 신호 찾기 → ③ 줄 세우기 → 줄이 하나씩 들어와요
  const replay = () => {
    setBuild({ phase: 1, found: 0 });
    later(() => setBuild({ phase: 2, found: 0 }), 1400);
    inList.forEach((_, i) => later(() => setBuild({ phase: 2, found: i + 1 }), 1400 + (i + 1) * 550));
    const t3 = 1400 + (inList.length + 1) * 550;
    later(() => setBuild({ phase: 3, found: inList.length }), t3);
    later(() => { setBuild(null); setReplayKey((k) => k + 1); }, t3 + 1200);
  };
  const buildView = () => {
    const live = db.elders.filter((e) => svcOf(e) === "서비스중"), recs = live.reduce((n, e) => n + e.records.length, 0);
    const steps = [`어르신 ${live.length}명의 기록 ${recs}건을 읽어요`, "한 분 한 분 평소와 비교해서 달라진 분을 찾아요", "급한 순서로 줄을 세워요"];
    return (
      <div className="build" aria-live="polite">
        <div className="b-who"><span className="who w02">{WHO["02"][0]}</span><span className="muted">{db.builtAt} · 오늘의 목록 만들기 (다시 보기)</span></div>
        <ol className="b-steps">{steps.map((t, i) => <li key={t} className={build!.phase > i + 1 ? "done" : build!.phase === i + 1 ? "now" : ""}><span className="n">{build!.phase > i + 1 ? "✓" : i + 1}</span>{t}</li>)}</ol>
        {build!.phase === 1 && <div className="b-bar"><i /></div>}
        {build!.phase >= 2 && <div className="b-found">{inList.slice(0, build!.found).map((x) => <span key={x.elderId} className="chip-f"><b>{x.elderId}</b>{x.reason}</span>)}{build!.phase === 2 && build!.found < inList.length && <span className="chip-f wait">찾는 중…</span>}</div>}
      </div>
    );
  };
  // C. 중지·사후관리 소식 (순위 없음): [할 일 있음] 먼저, 그 안에서 기한 있는 것 먼저 / [확인만]은 최신순
  const news = [...db.news].sort((a, b) => (a.kind === b.kind ? (a.due ? 0 : 1) - (b.due ? 0 : 1) || b.date.localeCompare(a.date) : a.kind === "할 일 있음" ? -1 : 1));
  // 일정 요약 한 줄: 이번 주(오늘~6일 뒤) 사례 일정
  const weekCases = CASES.filter((c) => -daysSince(c.date) >= 0 && -daysSince(c.date) <= 6);
  const weekLine = Object.entries(weekCases.reduce<Record<string, number>>((m, c) => ({ ...m, [c.kind]: (m[c.kind] || 0) + 1 }), {})).map(([k, v]) => `${k} ${v}건`).join(" · ");

  /* ---------- D. 상세 (작은 탭 3개: 기록·확인 요청 / 권장 다음 행동 / 연계 추천) ---------- */
  const detail = (e: Elder) => {
    const hasRecords = e.records.length > 0;
    const mx = db.today.find((m) => m.elderId === e.id), em = db.emergencies.find((z) => z.elderId === e.id && z.status !== "오분류");
    const topic = lowStreak(e) >= 1 ? "식사량" : "최근 기록", req = db.requests[`${e.id}|${topic}`];
    const causeKnown = Boolean(e.cause && e.cause !== "모르겠어요");
    const last = memos(e).slice(-1)[0];
    let ask;
    if (em) ask = <div className="srmsg" style={{ fontSize: 13.5 }}>긴급 건이에요. 확인 요청 대신 <b>전화로 확인</b>해요. (긴급 11가지에는 확인 요청 버튼이 없어요)</div>;
    else if (causeKnown) ask = <div className="cause"><IconCheck /><div><b>원인: {e.cause}</b><span className="muted">생활지원사가 기록할 때 이유 묻기에서 답했어요 · 그래서 확인 요청 버튼 대신 원인을 보여 줘요</span></div></div>;
    else if (req) ask = <div className="req"><b>확인 요청 보냄 · {req.date} · 답 기다림</b><span className="muted">같은 어르신·같은 주제({topic}) 요청은 하나만 열 수 있어요{req.note ? ` · 덧붙인 말: "${req.note}"` : ""}</span></div>;
    else if (reqOpen === e.id) ask = (
      <div className="req"><div className="lab">자동으로 붙는 내용 (이미 아는 것)</div>
        <ul className="known"><li>{nameOf(e.id)} ({e.id}) · {e.group}돌봄군 · {guOf(e)} {e.dong}</li>{mx && <li>{mx.reason}</li>}{last && <li>{last.date} 기록: &ldquo;{last.text}&rdquo;</li>}<li>원인: {e.cause === "모르겠어요" ? "생활지원사도 모름" : "기록 없음"}</li></ul>
        <input maxLength={80} value={reqNote} onChange={(ev) => setReqNote(ev.target.value)} placeholder="더 묻고 싶은 것 (선택) 예: 치아 상태도 봐 주세요" aria-label="더 묻고 싶은 것" />
        {reqError && <div className="srmsg">{reqError}</div>}
        <div className="fbacts"><button className="ghost" onClick={() => setReqOpen(null)}>취소</button>
          <button className="btn sm pri" onClick={async () => {
            try { setDb(await api.sendCheckRequest({ elderId: e.id, topic, note: reqNote.trim(), date: DEMO_TODAY.md })); setReqOpen(null); setReqNote(""); }
            catch { setReqError("요청을 보내지 못했어요. 쓴 내용은 남아 있어요."); }
          }}>생활지원사 {e.worker}에게 보내기</button></div>
        <span><span className="badge asm">가정</span> <span className="muted">생활지원사 화면에서 요청을 받고 답하는 기능은 A 확인 필요</span></span>
      </div>
    );
    else ask = (
      <>
        <div className="cause" style={{ background: "var(--bg)" }}><IconWhy /><div><b>원인: {e.cause === "모르겠어요" ? "생활지원사도 “모르겠어요”라고 답했어요" : "아직 기록이 없어요"}</b><span className="muted">그래서 확인 요청을 보낼 수 있어요</span></div></div>
        <button className="btn sm pri" style={{ alignSelf: "flex-start", padding: "0 16px" }} onClick={() => setReqOpen(e.id)}>생활지원사에게 확인 요청</button>
      </>
    );
    const reqDisabled = em ? "긴급은 전화로" : causeKnown ? "원인 확인됨" : req ? "요청 보냄" : "";
    const TABS = [["rec", "기록 · 확인 요청"], ["next", "권장 다음 행동"], ["link", "연계 추천"]] as const;
    return (
      <div key={`det-${flashKey}`} className={`panel det ${fromTown ? "det-flash" : ""}`}>
        {fromTown && <button className="det-back" onClick={() => setTab("town")}>← {fromTown} 방으로 돌아가기</button>}
        <div className="dhead"><Image className="av av-img" src={avatarOf(e.id)} alt="" width={48} height={48} unoptimized /><div><b>{nameOf(e.id)}</b><span className="muted">{e.id}{e.age ? ` · ${e.age}세 ${e.sex ?? ""}` : ""} · {e.group}돌봄군 · {guOf(e)} {e.dong} · 담당 생활지원사 {e.worker}</span></div>
          <div style={{ marginLeft: "auto", display: "flex", gap: 6, flexWrap: "wrap" }}><span className={`badge ${svcOf(e) === "서비스중" ? "gray" : "brand"}`}>{svcOf(e)}{e.svcNote ? ` · ${e.svcNote}` : ""}</span><button className="up-btn" onClick={() => setReg({ elderId: e.id, from: null })} title="기록을 읽다가 긴급이 보이면 눌러요. 긴급 직접 등록 창이 이 어르신으로 채워진 채 열려요">긴급으로 올리기</button>{em && <span className="badge attn">긴급 처리 중</span>}{mx && <span className="badge brand">오늘의 목록 {mx.rank}위</span>}</div></div>
        {isNewcomer(e) && <div className="newcomer"><span className="tag-new">새</span>새 대상자 — 개시 {e.start} ({daysSince(e.start!)}일째). 평소 기록이 적어 비교가 어려워요</div>}
        <div className="dtabs" role="tablist" aria-label="어르신 상세">
          {TABS.map(([k, n]) => <button key={k} role="tab" aria-selected={dtab === k} className={dtab === k ? "on" : ""} onClick={() => setDtab(k)}>{n}</button>)}
        </div>
        <div className="dbody">
          {dtab === "rec" && (hasRecords ? (
            <>
              {e.reports?.length ? (
                <div className="dsec sw-report"><h4>전담복지사 보고 <small>생활지원사 기록에서 비서 1이 &ldquo;전담복지사 보고&rdquo;로 붙인 것 · 긴급은 아니에요</small></h4>
                  {e.reports.map((r) => (
                    <div key={r.date + r.text} className="swr"><span className="who w01">{"비서 1"}</span><span className="tx"><b>{r.date}</b> {r.text}</span>
                      <button className="up-btn" onClick={() => setReg({ elderId: e.id, from: `${r.date} 기록: ${r.text}` })}>긴급으로 올리기</button></div>
                  ))}
                  <span className="muted swr-note">한 번만 나온 신호는 긴급 칸에 바로 올리지 않아요. 보고 판단은 전담복지사가 해요.</span>
                </div>
              ) : null}
              <div className="dsec"><h4>최근 기록 <small>확인 전화를 줄이려고 먼저 한 화면에 보여 줘요</small></h4>
                <div className="week">{e.records.filter((r) => r.meal).slice(-4).map((r, i) => <div key={i} className={`${r.meal === "소량" ? "lo" : ""} ${r.date === DEMO_TODAY.md ? "new" : ""}`}>{r.date}<b>{r.meal ?? "—"}</b></div>)}</div>
                <div className="recs">{memos(e).slice(-3).reverse().map((m, i) => <div key={i} className="memo"><b>{m.date} · 생활지원사 {e.worker}</b>{m.text}</div>)}</div>
                <div className="alert"><small>미정 · 태그 구조 (신은혜 공유 기다림)</small>상태·변화한 점·체크해야 할 점 표시 자리</div>
              </div>
              <div className="dsec"><h4>원인 · 확인 요청</h4>{ask}</div>
            </>
          ) : <div className="box record-state"><b>아직 기록이 없어요</b><span>첫 방문 기록이 들어오면 여기에 쌓여요.</span></div>)}
          {dtab === "next" && (
            <div className="dsec"><h4>권장 다음 행동 <small>업무매뉴얼에 있는 행동만 · 고르는 건 전담복지사</small></h4>
              <div className="nexts">{NEXT_ACTIONS.map((n, i) => {
                if (!hasRecords && n !== "방문 상담") return null;
                if (i === 0) return <button key={n} disabled={Boolean(reqDisabled)} onClick={() => { setReqOpen(e.id); setDtab("rec"); }}>{n}{reqDisabled && <><br /><small>{reqDisabled}</small></>}</button>;
                if (i === 5) return <button key={n} className="go" onClick={() => setDtab("link")}>{n} ▸</button>;
                const k = `${e.id}|${n}`, on = acts[k];
                return <button key={n} className={on ? "sel" : ""} onClick={() => setActs({ ...acts, [k]: !on })}>{on ? "✓ " : ""}{n}</button>;
              })}</div></div>
          )}
          {dtab === "link" && (hasRecords ? recommend(e) : <div className="box muted">기록이 쌓이면 연계 추천을 보여 줘요</div>)}
        </div>
      </div>
    );
  };

  /* ---------- F. 연계 추천 (왼쪽: 제7호 한 줄·판단용 사실·결정 / 오른쪽: 기관·지도) ---------- */
  const recommend = (e: Elder) => {
    const kk = ORGS[e.dong] || [], all = [...kk, ...WELFARE];
    const provider = prov[e.id] || all[0].name, decision = dec[e.id];
    const txt = memos(e).map((m) => m.text).join(" ");
    const pg = (i: number) => <div className="pg"><span>{PROGRAMS[i % 5][0]} · {PROGRAMS[i % 5][1]}<span className="dm">더미</span></span></div>;
    const org = (o: (typeof all)[number], i: number) => <div key={o.name} className="org"><b><span className="num">{i + 1}</span>{o.name}</b><span className="addr">{o.address}</span>{pg(i)}</div>;
    return (
      <div className="frec">
        <div className="muted">서식 제7호 한 줄 · 결정은 전담복지사가 해요</div>
        <div className="f7g">
          <div className="w2"><span>대분류 › 중분류 › 소분류</span><b>사회참여지원 › 사회참여 활동 › 사회관계활동</b></div>
          <div className="w2"><span>제공자</span><select aria-label="제공자 고르기" value={provider} onChange={(ev) => setProv({ ...prov, [e.id]: ev.target.value })}>{all.map((o) => <option key={o.name}>{o.name}</option>)}</select></div>
          <div className="w2"><span>서비스 목표</span><b>또래와 만나는 시간 늘리기 <span className="ai">AI 예시</span></b></div>
          <div className="w2"><span>상세 내용</span><b>같은 동 경로당 프로그램 참여 안내 <span className="ai">AI 예시</span></b></div>
        </div>
        <div className="basis"><IconPin />거리가 아니라 같은 동·구 기준입니다</div>
        <div className="fwrap">
          <div className="fcol orgs">
            <h5>경로당 · 같은 동 ({e.dong}) {kk.length}곳</h5>
            {kk.length ? kk.map((o, i) => org(o, i)) : <div className="box muted">같은 동에 등록된 경로당 자료가 없어요. 같은 구 복지관을 먼저 보여 줘요</div>}
          </div>
          <div className="fcol orgs">
            <h5>복지관 · 같은 구 ({guOf(e)}) {WELFARE.length}곳</h5>
            {WELFARE.map((o, i) => org(o, i + kk.length))}
          </div>
          <div className="fcol">
            {e.group === "일반" ? (
              <div>
                <div className="facts"><div>일반돌봄군 한도<b>월 16시간 미만</b></div><div>현재 계획<b>12시간 <span className="dm">더미</span></b></div><div>남은 여유<b>약 4시간</b></div></div>
                <div className="muted" style={{ marginTop: 4 }}>판단용 사실 · 한도는 B 요구사항 v1 예시, 여유는 직접 계산</div>
              </div>
            ) : <div className="alert"><small>확인 필요 · B</small>중점돌봄군 시간 기준을 받으면 판단용 사실을 보여 줘요</div>}
            <div className="recs">
              <div className="memo"><b>근거 기록</b>{memos(e).slice(-2).map((m) => `${m.date} "${m.text}"`).join(" / ")}</div>
              <div className="memo"><b>주의사항 <span className="ai">AI 예시</span></b>{/무릎|허리|아프|넘어지/.test(txt) ? "거동이 불편할 수 있어요. 계단이나 먼 곳은 피해요" : "특별한 주의사항은 없어요"}</div>
            </div>
            <div className="f7g one"><div><span>주기·빈도·시간 (제7호) · 비워 뒀어요, 전담복지사가 채워요</span><div className="empty3"><input placeholder="주기" aria-label="주기" /><input placeholder="빈도" aria-label="빈도" /><input placeholder="시간" aria-label="시간" /></div></div></div>
            {decision ? (
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}><span className={`badge ${decision === "연계" ? "ok" : "gray"}`}>{decision === "연계" ? "✓ 연계하기로 결정" : "보류"} · 제공자 {provider}</span>
                <button className="link" onClick={() => { const d = { ...dec }; delete d[e.id]; setDec(d); }}>되돌리기</button></div>
            ) : (
              <div className="fbacts" style={{ justifyContent: "flex-start" }}><button className="btn sm" onClick={() => setDec({ ...dec, [e.id]: "보류" })}>보류</button><button className="btn sm pri" onClick={() => setDec({ ...dec, [e.id]: "연계" })}>연계하기</button></div>
            )}
          </div>
          <div className="fcol fmap">
            <div className="map"><div className="mtop">지도 <span className="badge gray">핀 {all.length}곳</span></div>
              <div className="canvas"><div className="slot"><small>지도 API 선택 미정 · UI·UX 담당</small>기관 주소를 지도 API에 넘겨 핀으로 보여 줘요</div></div>
              <div className="mcap">거리가 아니라 같은 동·구 기준이에요. 지도로 한 번 더 봐 주세요</div></div>
            <div className="muted fnote">※ 프로그램은 <span className="dm">더미</span>, 안내 전 기관에 확인 · 기관 이름·주소는 대구시 공개 데이터</div>
            <details className="others"><summary>나머지 6가지 연계 · 연결처와 추천 방식 미정 (4단계)</summary><ul><li>생활지원</li><li>주거지원</li><li>건강지원</li><li>특화지원</li><li>장기요양</li><li>통합돌봄</li></ul></details>
          </div>
        </div>
      </div>
    );
  };

  const modalEm = db.emergencies.find((x) => x.id === modal && x.form13);
  const selected = sel ? db.elders.find((x) => x.id === sel) : null;
  const open = db.emergencies.filter((x) => !x.status).length;
  const reqCount = Object.keys(db.requests).length;
  const kpis: { key: string; lab: string; num: number; unit: string; sub: string; icon: ReactNode; attn?: boolean; go: () => void }[] = [
    { key: "em", lab: "긴급 · 처리 전", num: open, unit: "건", sub: live ? `들어온 긴급 ${live}건 중` : "지금 들어온 긴급은 없어요", icon: <IconWarn />, attn: open > 0, go: () => { setTab("today"); scrollTo("em"); } },
    { key: "today", lab: "오늘의 목록 · 남은 분", num: active.length, unit: "명", sub: `전체 ${db.today.length}명 · 처리함 ${done.length}명`, icon: <IconList />, go: () => { setTab("today"); scrollTo("todaylist"); } },
    { key: "req", lab: "확인 요청 · 답 기다림", num: reqCount, unit: "건", sub: "생활지원사에게 보낸 것", icon: <IconSend />, go: () => { setTab("today"); scrollTo("todaylist"); } },
  ];

  return shell(
    <>
      {/* 요약 카드 3개 (기록 끊긴 분은 12/11 지움): 숫자는 모두 가상 데이터에서 센 값이에요 */}
      <div className="kpis">
        {kpis.map((k) => (
          <button key={k.key} className={`kpi ${k.attn ? "attn" : ""}`} onClick={k.go} title={k.sub}>
            <span className="k-ic">{k.icon}</span>
            <span className="k-tx"><span className="k-lab">{k.lab}</span><span className="k-num">{k.num}<small>{k.unit}</small></span><span className="k-sub">{k.sub}</span></span>
          </button>
        ))}
      </div>

      {tab === "today" && (
        <div className={`board ${dtab === "link" && selected ? "link-mode" : ""}`}>
          {/* 1열: 긴급 위 + 오늘의 목록 아래 (기록 끊긴 분 칸은 지움) */}
          <div className="bcol">
            <section aria-label="긴급" id="em" className="panel em-sec">
              <div className="em-head"><h2><IconWarn />긴급 {live > 0 && <span className="badge attn">{live}건</span>}</h2><span className="muted">들어오는 즉시 떠요</span>
                <details><summary>종류 11가지</summary><p>{EMERGENCY_KINDS}</p></details>
                <button className="reg-btn" onClick={() => setReg({ elderId: null, from: null })} title="전화로 먼저 보고받은 긴급을 직접 카드로 만들어요">+ 긴급 직접 등록</button></div>
              {/* B 요구사항 "가장 중요" 문구 — 12/11 지웠다가 다시 넣음 (오해를 막는 칸) */}
              <p className="em-law"><IconWarn />시스템은 신고·보고를 대신하지 않습니다 · 신고와 보고는 사람이 직접 해요</p>
              {db.emergencies.length
                ? <div className="em-list cscroll">{db.emergencies.map(emCard)}</div>
                : <div className="em-empty">지금 들어온 긴급은 없어요. 새 긴급은 이 칸에 바로 떠요.</div>}
            </section>

            {/* 1열 아래: 오늘의 목록 (12/11 긴급 밑으로 · 전체 2칸 레이아웃) */}
            <div className="panel list-card" id="todaylist">
              <div className="ph"><h3>오늘의 목록</h3><span className="muted">{db.builtAt} 기준 · 하루 고정</span>
                <button className="replay" onClick={replay} disabled={Boolean(build)} title="비서 2가 아침 8시에 목록을 만드는 과정을 다시 보여 줘요">▶ 아침 8시 만들기 다시 보기</button></div>
              <div className="todo-line">신호 기준·점수·보일 인원 미정 (2단계) · 데모: &ldquo;식사량 소량 연속&rdquo;만 봐요, 신호 있는 분만</div>
              {build ? buildView() : <div key={`rp-${replayKey}`} className={`cscroll li-list ${replayKey ? "replayed" : ""}`}>
                {db.noContact.filter((n) => n.tries.length >= 2).map(ncRow)}
                {active.length ? active.map((x, i) => <div key={x.elderId} className="li-wrap" style={{ ["--i" as string]: i + 1 }}>{liRow(x)}</div>) : <div className="box muted">{db.today.length ? "모두 처리했어요" : "오늘은 신호가 있는 분이 없어요. 신호가 없다고 괜찮다는 뜻은 아니에요."}</div>}
                {done.length > 0 && <details className="donegrp" open><summary>처리함 {done.length}명 · 아래로 내려감</summary>{done.map(liRow)}</details>}
              </div>}
            </div>

            {/* C. 중지·사후관리 소식 (오늘의 목록 아래, 순위 없음) */}
            <section className="panel news-card" aria-label="중지·사후관리 소식">
              <div className="ph"><h3>중지·사후관리 소식</h3><span className="muted">순위 없음 · 들어온 특이사항만</span></div>
              <div className="cscroll news-list">
                {news.length ? news.map((n) => {
                  const e = byId(n.elderId);
                  return (
                    <div key={n.id} className={`nw ${n.kind === "할 일 있음" ? "todo" : ""}`}>
                      <span className={`nw-k badge ${n.kind === "할 일 있음" ? "brand" : "gray"}`}>{n.kind}</span>
                      <button className="nw-who" onClick={() => choose(n.elderId)}>{nameOf(n.elderId)}</button>
                      <span className="nw-st">{svcOf(e)}{e.svcNote ? `(${e.svcNote})` : ""}</span>
                      <span className="nw-tx" title={n.text}>{n.text}</span>
                      {n.due && <span className="nw-due">기한 {n.due}</span>}
                      {svcOf(e) !== "사후관리" && svcOf(e) !== "서비스중" && <button className="link" title="서비스중으로 바꾸고, 다음 날 아침 오늘의 목록에 다시 들어가요" onClick={async () => setDb(await api.resumeService(n.elderId))}>재개</button>}
                    </div>
                  );
                }) : <div className="box muted">새 소식이 없어요</div>}
              </div>
            </section>

            {/* 일정 요약 한 줄 → 사례 일정 페이지 */}
            <button className="week-line" onClick={() => setTab("cases")}><IconCalendar /><b>이번 주</b>{weekLine || "사례 일정이 없어요"}<span className="go">사례 일정 →</span></button>
          </div>

          {/* 2열: 어르신 상세 */}
          {selected ? detail(selected) : <div className="panel det muted">왼쪽에서 어르신을 골라 주세요</div>}
        </div>
      )}

      {tab === "town" && (
        <TownRooms elders={db.elders} emergencies={db.emergencies} today={active} room={townRoom} onRoom={setTownRoom} onChoose={chooseFromTown} />
      )}

      {tab === "cases" && (
        <div className="panel board-one"><div className="ph"><h3>사례 일정</h3><span className="muted">항목은 정해짐, 화면 세부는 미정 · 날짜는 더미</span></div>
          <table className="cases"><thead><tr><th>종류</th><th>어르신</th><th>날짜</th><th>할 일</th><th /></tr></thead><tbody>
            {CASES.map((c) => <tr key={c.kind + c.elderId}><td className="ctype">{c.kind}</td><td>{nameOf(c.elderId)}</td><td>{c.date}</td><td>{c.todo}</td><td>{c.draft && <button className="ghost" onClick={() => setDraftOpen(!draftOpen)}>재사정 초안 보기</button>}</td></tr>)}
          </tbody></table>
          {draftOpen && <div className="alert"><small>가정 · 미정 (project.md 5-4)</small>재사정 초안은 1년치 기록으로 만들어요. 어느 페이지·에이전트가 맡을지 정해지지 않아서 아직 비워 뒀어요</div>}
        </div>
      )}

      {tab === "weekly" && (
        <div className="panel board-one"><div className="ph"><h3>주간 요약</h3><span className="muted">주 1회 · 주간회의·사례실무회의용</span></div>
          <div className="slot"><small>내용 미정 · B (뒤 단계)</small>들어갈 내용이 정해지면 이 자리에 한 장으로 보여 줘요</div></div>
      )}

      {alertEm && (() => {
        const x = db.emergencies.find((z) => z.id === alertEm); if (!x) return null;
        const why = db.log.find((l) => l.em === x.id && l.who === "02"), day = x.at.split(" ")[0];
        return (
          <div className="em-alert-back" onClick={() => setAlertEm(null)}>
            <div className="em-alert" role="alertdialog" aria-label={`방금 들어온 긴급 ${x.type}`} onClick={(ev) => ev.stopPropagation()}>
              <div className="ea-top"><IconWarn /><b>방금 들어온 긴급</b><span className="muted">{x.at} · 생활지원사 {byId(x.elderId).worker}</span></div>
              <div className="ea-who"><Image className="pf" src={avatarOf(x.elderId)} alt="" width={72} height={72} unoptimized /><div><span className="em-type">⚠ {x.type}</span><b>{nameOf(x.elderId)}</b><p>&ldquo;{x.text}&rdquo;</p></div></div>
              <ol className="ea-chain">
                <li><span className="who w01">{WHO["01"][0]}</span>생활지원사 메모를 정리했어요</li>
                <li><span className="who w02">{WHO["02"][0]}</span>{why ? why.text.replace(`${nameOf(x.elderId)} · `, "") : "긴급으로 분류했어요"}</li>
                <li><span className="who w사람">{WHO["사람"][0]}</span>처리 결과는 사람이 골라요 · 유선 {addDays(day, 1)}까지 · 서류 {addDays(day, 3)}까지</li>
              </ol>
              <p className="ea-law">시스템은 신고·보고를 대신하지 않습니다 · 현장 119·112 → 기관 유선 보고 → 보호자 연락</p>
              <div className="ea-acts"><button className="btn sm" onClick={() => setAlertEm(null)}>나중에</button>
                <button className="btn sm pri" onClick={() => { setAlertEm(null); choose(x.elderId); scrollTo("em"); }}>지금 확인하기</button></div>
            </div>
          </div>
        );
      })()}

      {reg && (
        <EmergencyRegister elders={db.elders} elderId={reg.elderId} from={reg.from} onClose={() => setReg(null)}
          onSave={async (input) => { setDb(await api.registerEmergency(input)); setReg(null); choose(input.elderId); scrollTo("em"); }} />
      )}

      {modalEm && (
        <Form13Drawer em={modalEm} onClose={() => setModal(null)}
          onSave={async (form, checked) => { setDb(await api.saveForm13(modalEm.id, form, checked)); if (checked) setModal(null); }} />
      )}
    </>
  );
}
