"use client";
// 전담복지사 화면 (PC). 시연 데모 v4를 옮겼어요. 기준: 정채은(B) 요구사항 버전 1 (12/11)
// A 긴급 칸 / B 오늘의 목록 / C 중지·사후관리 소식 / 일정 요약 한 줄 / D 어르신 상세 / F 연계 추천 / G 사례 일정 / 제13호 초안 (E 주간 요약은 뺌 · 12/14)
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { VisitQuestion } from "@/lib/types";
import Image from "next/image";
import Link from "next/link";
import "../screens.css";
import TownMap from "./TownMap";
import * as api from "@/lib/api";
import { SERVICE, SERVICE_TIP } from "@/lib/brand";
import {
  CASES, DEMO_TODAY, ELDER_PROTECT, EMERGENCY_KINDS, FEEDBACK_WHY, MENTAL_CENTER, NEXT_ACTIONS, ORGS, STORAGE_KEY, SURVEY_Q, TOP_N, TOPICS, WELFARE,
  addDays, applyLive, avatarOf, daysSince, groupCandidates, guOf, untested, isNewcomer, lt, memos, nameOf, sundayOf, svcOf,
} from "@/lib/mock";
import type { AgentLog, Dashboard, Elder, Emergency, EmergencyStatus, FeedbackKind, LinkRec, TodayItem } from "@/lib/types";
import { DEMO_ANSWERS, F7, INST, WIDE, planFor, usualPlace, type Inst, type LinkKind } from "@/lib/links";
import {
  IconCalendar, IconCheck, IconGrid, IconHome, IconList, IconPhone, IconPin, IconReset, IconSend, IconWarn, IconWhy,
} from "@/components/icons";
import CareAssistantPanel from "./CareAssistantPanel";
import Form13Drawer from "./Form13Drawer";
import EmergencyRegister from "./EmergencyRegister";

type CasePop = { kind: "gc" | "day" | "un" | "chg"; key: string; x: number; y: number; up: boolean }; // up: 아래쪽이면 위로 펼쳐요 (y = 아래에서 잰 거리)
type Tab = "today" | "em" | "town" | "cases" | "weekly";
const STATUSES: EmergencyStatus[] = ["입원·사고 처리함", "종결", "서비스 중지", "계속+관찰 강화", "오분류"]; // B 요구사항 A (12/11, 5개)
const SUICIDE = ["자살 관련 표현", "자살 시도"];
// 피드백 버튼 화면 이름 (DB 값은 확인·수정·무시 그대로 · "무시"는 화면에 안 써요, B 요구사항 버전 2 B)
const FB_LABEL: Record<FeedbackKind, string> = { 확인: "확인함", 수정: "순서 바꿈", 무시: "이번 주 제외" };
const NC_WHO = ["보호자", "이웃", "경로당", "관리사무소", "기타"];
const REJECT_WHY = ["어르신이 원하지 않으심", "이미 받고 계심", "기록과 맞지 않음", "기타"];
// 비서 이름 (쉬운 말 + 원래 이름)
const WHO: Record<AgentLog["who"], [string, string]> = { "01": ["비서 1 · 기록 정리", "Agent 01"], "02": ["비서 2 · 우선순위", "Agent 02"], "03": ["비서 3 · 연계", "Agent 03"], 사람: ["전담복지사", "사람"] };
const REVEAL_MS = 900; // 새 활동 줄이 하나씩 나타나는 간격
function activityTarget(entry: AgentLog) {
  if (entry.em || /긴급 칸|제13호 초안/.test(entry.text)) return "em";
  if (entry.who === "03") return "link";
  if (/연락 안 됨.*맨 위에 올렸어요/.test(entry.text)) return "contact";
  if (/다시 계산 → \d+위/.test(entry.text)) return "rank";
  if (entry.text.includes("소식 칸")) return "news";
  return "record";
}
// 왼쪽 메뉴 = 예전 탭 3개 (레이아웃: 대시보드형, 12/11)
// 주간 요약은 이번에 만들지 않아요 (다른 화면과 겹쳐서 · 채은 12/14)
// 긴급은 오늘 화면에서 빼서 따로 페이지 (혜림 12/14)
const NAV = [["today", "오늘", IconGrid], ["em", "긴급", IconWarn], ["town", "지도로 보기", IconPin], ["cases", "사례 일정", IconCalendar]] as const;
const ymd = (d: string) => (/^\d{4}-\d{2}-\d{2}/.test(d) ? `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}` : d); // "2026-12-09" → "12/9"
const scrollTo = (id: string) => setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);

export default function SocialWorkerApp() {
  const [db, setDb] = useState<Dashboard | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [tab, setTab] = useState<Tab>("today");
  const [townRoom, setTownRoom] = useState<string | null>(null); // 지도로 보기: 고른 동 (상세에서 돌아오면 그대로)
  const [fromTown, setFromTown] = useState<string | null>(null); // 방에서 캐릭터를 눌러 상세로 왔을 때 그 동 이름
  const [flashKey, setFlashKey] = useState(0);
  const [sel, setSel] = useState<string | null>(null);
  const [fbOpen, setFbOpen] = useState<{ id: string; kind: FeedbackKind; why: string; note: string } | null>(null);
  const [reqOpen, setReqOpen] = useState<string | null>(null);
  const [reqNote, setReqNote] = useState("");
  const [reqError, setReqError] = useState("");
  const [acts, setActs] = useState<Record<string, boolean>>({});
  // [상담 준비] 질문 (저장하지 않아요 · 채은 12/14)
  const emOpen = db ? db.emergencies.filter((x) => !x.status).length : 0; // 처리 전 긴급 (왼쪽 메뉴 표시)
  const [emSel, setEmSel] = useState<string | null>(null); // 긴급 페이지: 고른 긴급 (없으면 처리 전 첫 번째)
  const [calMonth, setCalMonth] = useState<string | null>(null); // 사례 일정 달력: 보고 있는 달 "2026-12" (처음엔 오늘이 있는 달)
  const [casePop, setCasePop] = useState<CasePop | null>(null); // 사례 일정: 이름·날짜를 누르면 뜨는 작은 창
  const [candQ, setCandQ] = useState(""); // 사례 일정: 전환 후보 이름 찾기
  useEffect(() => { if (!casePop) return; const esc = (ev: KeyboardEvent) => { if (ev.key === "Escape") setCasePop(null); }; window.addEventListener("keydown", esc); return () => window.removeEventListener("keydown", esc); }, [casePop]);
  const [prep, setPrep] = useState<{ id: string; st: "load" | "ok" | "fail"; qs: VisitQuestion[] } | null>(null);
  const [dtab, setDtab] = useState<"rec" | "next" | "link" | "draft">("rec");
  const [modal, setModal] = useState<string | null>(null);
  // 2단계: 비서가 일하는 장면
  const [shown, setShown] = useState<string[]>([]); // 화면에 나타난 활동 줄 id (새 줄은 하나씩)
  const [logOpen, setLogOpen] = useState(false);
  const [notices, setNotices] = useState<AgentLog[]>([]);
  const [highlights, setHighlights] = useState<AgentLog[]>([]);
  const [newLinks, setNewLinks] = useState<string[]>([]);
  const [alertEm, setAlertEm] = useState<string | null>(null); // 크게 알리는 긴급
  const [alarm, setAlarm] = useState(false); // 화면 테두리 빨갛게
  const [build, setBuild] = useState<{ phase: 1 | 2 | 3; found: number } | null>(null); // 아침 8시 목록 만들기 다시 보기
  const [replayKey, setReplayKey] = useState(0);
  // 3단계: [긴급 직접 등록] 창 (elderId가 있으면 상세의 [긴급으로 올리기]에서 연 것)
  const [reg, setReg] = useState<{ elderId: string | null; from: string | null } | null>(null);
  // 버전 2 (12/15)
  const [more, setMore] = useState(false); // 오늘의 목록 9위 아래 보기
  const [ncOpen, setNcOpen] = useState<string | null>(null); // [간접 확인됨] 누구에게
  const [resumeOpen, setResumeOpen] = useState<{ id: string; text: string } | null>(null); // 입원 재개: 퇴원 후 상황
  const [reqTopic, setReqTopic] = useState("식사량");
  const [find, setFind] = useState(""); // 어르신 찾기 (12/14 · 목록에 없는 어르신 상세로 가는 길)
  const [ltc, setLtc] = useState<Record<string, boolean>>({}); // [장기요양 추천 보기]
  const [made, setMade] = useState<Record<string, "wait" | "done">>({}); // 9위 아래: 누를 때 추천 만들기
  const [adopt, setAdopt] = useState<{ id: string; kind: LinkKind; org: string } | null>(null);
  const [reject, setReject] = useState<{ id: string; kind: LinkKind; why: string; etc: string } | null>(null);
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
    fresh.forEach((entry, i) => later(() => {
      setShown((sh) => [...sh, entry.id]);
      if (entry.who === "사람") return;
      setNotices((items) => [...items, entry].slice(-3));
      setHighlights((items) => [...items, entry]);
      const elderId = entry.elderId;
      if (entry.who === "03" && elderId) {
        setNewLinks((ids) => ids.includes(elderId) ? ids : [...ids, elderId]);
      }
      later(() => setHighlights((items) => items.filter((x) => x.id !== entry.id)), 2000);
      later(() => setNotices((items) => items.filter((x) => x.id !== entry.id)), 4000);
    }, i * REVEAL_MS));
    const pop = fresh.find((x) => x.pop && x.em);
    if (pop) later(() => { setAlertEm(pop.em!); setAlarm(true); later(() => setAlarm(false), 3200); }, fresh.length * REVEAL_MS);
  }, [db]);

  const load = () => api.getDashboard().then((d) => { if (!api.USE_MOCK) applyLive(d.elders); setDb(d); setLoadError(false); setSel((s) => s ?? d.today[0]?.elderId ?? d.elders[0]?.id ?? null); }).catch(() => setLoadError(true));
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

  const resetDemo = async () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    seenRef.current = null;
    setNotices([]); setHighlights([]); setNewLinks([]); setAlarm(false);
    setAlertEm(null); setBuild(null); setDb(await api.resetDemo()); setSel(null); setFbOpen(null); setActs({}); setDtab("rec"); setMade({}); setLtc({}); setMore(false); setAdopt(null); setReject(null); setNcOpen(null); setResumeOpen(null); setTab("today");
  };
  // 시연 장면: 생활지원사가 긴급 메모를 저장한 것처럼
  const DEMO = api.USE_MOCK; // 실제 DB 연결이면 시연용 버튼을 숨겨요 (누르면 예시 데이터로 바뀌어서 · 재훈 12/14 요청)
  // 사례 일정은 아직 더미데이터에서 계산한 것 (재훈 DB에 칸이 생기면 바꿔요) → 실제 연결이면 DB에 있는 어르신 것만
  const inDb = db && !DEMO ? CASES.filter((c) => db.elders.some((x) => x.id === c.elderId)) : CASES;
  // 사후관리 중인 분은 재사정·모니터링 알림에서 빼요 (채은 12/14)
  const cases = inDb.filter((c) => !(/재사정|모니터링/.test(c.kind) && db?.elders.find((x) => x.id === c.elderId)?.svc === "사후관리"));
  // [확인함] 누른 알림: 기한 전이면 흐리게 남기고 메인 일정 한 줄 숫자에서 빼요. 기한이 지나면 다시 진하게 "기한 지남"
  const checkedOf = (c: { kind: string; elderId: string }) => db?.alertChecks?.[`${c.kind}|${c.elderId}`];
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
            <button key={k} className={tab === k ? "on" : ""} aria-current={tab === k ? "page" : undefined} onClick={() => setTab(k)}><Ic />{n}
              {/* 처리 전 긴급이 있으면 N (처리 결과를 고르면 사라져요 · 🚨는 12/14 뺌) */}
              {k === "em" && emOpen > 0 && <span className="nav-new" aria-label={`처리 전 긴급 ${emOpen}건`}><b>N</b></span>}</button>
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
            {cases.slice(0, 3).map((c) => (
              <button key={c.kind + c.elderId} className={`su-row ${c.overdue ? "late" : ""}`} onClick={() => choose(c.elderId)}>
                <span className="dt">{c.date}</span><span><b>{c.kind}{c.overdue ? " · 기한 지남" : ""}</b><small>{nameOf(c.elderId)}</small></span>
              </button>
            ))}
            <small className="su-note">더미데이터에서 계산한 날짜예요</small>
          </div>
        )}
        <div className="side-foot">
          {DEMO ? (
            <div className="side-note">
              <b>시연용 가상 데이터</b>
              <span>어르신·기록·프로그램은 가상이고, AI 결과는 미리 정한 예시예요.</span>
              <button className="sim" onClick={simulate} title="생활지원사가 오늘의 목록 1위 어르신의 긴급 메모를 저장한 것처럼 해요 (시연용 글)">▶ 긴급 메모 들어오는 장면</button>
              <button onClick={resetDemo}><IconReset />시연 처음부터</button>
            </div>
          ) : (
            <div className="side-note">
              <b>팀 DB에 연결됨</b>
              <span>어르신은 모두 가상(더미)이에요. 생활지원사가 저장한 기록이 여기로 들어와요.</span>
            </div>
          )}
        </div>
      </aside>
      <main className="dmain">
        <header className="dtop">
          <div>
            <h1 className="sr-only">전담복지사 · 오늘</h1>{/* 12/11 인사말 지움 · 화면 읽기 프로그램용 제목만 남김 */}
            <div className="dt-row"><p className="muted dt-line"><b className="dt-date">{DEMO_TODAY.label}</b> {DEMO ? "가상 날짜" : "오늘"}{db ? ` · 오늘의 목록 ${db.builtAt} 기준` : ""}</p>
              {db && finder()}</div>
          </div>

          <div className="jlegend">
            <span className="badge brand">B 요구사항 버전 3 후보 (12/14) 기준</span>
            <span><i className="lg-todo" />미정</span><span><span className="badge asm">가정</span>A 확인 필요</span><span><span className="dm">더미</span>가짜 정보</span>
          </div>
        </header>
        {content}
      </main>
    </div>
  );

  /* ---------- 어르신 찾기: 이름·번호·동으로 찾아 상세로 (오늘의 목록에 없는 분도) ---------- */
  function finder() {
    if (!db) return null;
    const q = find.trim(), Q = q.toUpperCase();
    const hits = q ? db.elders.filter((e) => (e.name ?? "").includes(q) || e.id.includes(Q) || e.id.replace("E-", "").includes(q) || e.dong.includes(q)).slice(0, 8) : [];
    const stOf = (e: Elder) => {
      if (db.emergencies.some((z) => z.elderId === e.id && !z.status)) return <span className="badge attn">긴급</span>;
      if (db.today.some((x) => x.elderId === e.id) && !db.feedback[e.id]) return <span className="badge brand">오늘의 목록</span>;
      const sv = svcOf(e); return sv !== "서비스중" ? <span className="badge gray">{sv}</span> : null;
    };
    const go = (id: string) => { choose(id); setFind(""); };
    return (
      <div className="finder" role="search">
        <input value={find} onChange={(ev) => setFind(ev.target.value)} placeholder="어르신 찾기 · 이름, 번호(E-076), 동" aria-label="어르신 찾기"
          onKeyDown={(ev) => { if (ev.key === "Enter" && hits[0]) go(hits[0].id); if (ev.key === "Escape") setFind(""); }} />
        {q && (
          <div className="find-list" role="listbox" aria-label="찾은 어르신">
            {hits.length ? hits.map((e) => (
              <button key={e.id} role="option" aria-selected={false} onClick={() => go(e.id)}>
                <Image className="pf" src={avatarOf(e.id)} alt="" width={28} height={28} unoptimized />
                <span><b>{nameOf(e.id)}</b><small>{e.id} · {e.dong} · {e.group}돌봄군 · 생활지원사 {e.worker}</small></span>{stOf(e)}
              </button>
            )) : <div className="find-none">&ldquo;{q}&rdquo;에 맞는 어르신이 없어요</div>}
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
  const choose = (id: string) => { setSel(id); setReqOpen(null); setReqError(""); setDtab("rec"); setTab((t) => (t === "em" ? "em" : "today")); setFromTown(null); setCasePop(null); };
  function openActivity(entry: AgentLog) {
    const id = entry.elderId;
    const target = activityTarget(entry);
    setNotices((items) => items.filter((x) => x.id !== entry.id));
    if (!id) { setLogOpen(true); return; }
    choose(id);
    setTab(target === "em" ? "em" : "today"); // 긴급은 긴급 페이지에서 보여요
    if (target === "em") setEmSel(entry.em ?? null);
    setLogOpen(false);
    if (target === "link") {
      setDtab("link");
      setNewLinks((ids) => ids.filter((x) => x !== id));
    }
    if (target === "rank") setMore(true);
    later(() => {
      const node = document.getElementById(`activity-${target}-${id}`)
        ?? document.getElementById(target === "em" ? "em" : target === "news" ? "activity-news" : "activity-detail");
      node?.scrollIntoView({ block: "nearest", behavior: "instant" });
    }, 50);
  }
  function highlightFor(id: string, target: string) {
    const entry = highlights.findLast((x) => x.elderId === id && activityTarget(x) === target);
    return entry ? ` activity-highlight w${entry.who}` : "";
  }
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
          {x.direct && <span className="badge reg-b" title="생활지원사가 태그 확인 화면에서 긴급을 직접 골랐어요 (직접_표시)">생활지원사 직접 표시</span>}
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

  /* ---------- B. 오늘의 목록 (버전 2: 기록이 들어올 때마다 그 어르신만 다시 계산 · 첫 화면 8명 + [더 보기]) ---------- */
  const liRow = (x: TodayItem, no?: number) => {
    const f = db.feedback[x.elderId], e = byId(x.elderId);
    // 달라진 점: ↑ 방금 올라옴 (8위 안에 새로 들거나 3계단 이상) / ● 새로 들어옴 / ● 다시 들어옴 — [확인함]까지 남아요. 어제 대비는 안 써요
    const mark = x.back ? <span className="delta new">● 다시 들어옴 ({x.back} 확인함)</span>
      : x.up ? <span className="delta up">↑ 방금 올라옴 ({x.up} 기록)</span>
      : x.fresh ? <span className="delta new">● 새로 들어옴 ({x.fresh})</span> : null;
    let bottom;
    if (f) bottom = (
      <div className="fbd"><span className={`badge ${f.kind === "확인" ? "ok" : f.kind === "무시" ? "gray" : "brand"}`}>{f.date} {f.at ?? ""} {FB_LABEL[f.kind]}{f.until ? ` (~${f.until})` : ""}{f.rank ? ` · 그때 ${f.rank}위` : ""}{f.why ? ` · ${f.why}` : ""}{f.note ? ` · ${f.note}` : ""}</span>
        <button className="link" onClick={async () => setDb(await api.sendFeedback(x.elderId, null))}>되돌리기</button></div>
    );
    else if (fbOpen?.id === x.elderId) bottom = (
      <div className="fbbox"><div className="lab">{FB_LABEL[fbOpen.kind]} 이유 · 고르고, 필요하면 짧게 적어요</div>
        <div className="chips">{FEEDBACK_WHY.map((w) => <button key={w} className={`chip sm ${fbOpen.why === w ? "on" : ""}`} onClick={() => setFbOpen({ ...fbOpen, why: fbOpen.why === w ? "" : w })}>{w}</button>)}</div>
        <input maxLength={60} placeholder="짧게 더 적기 (선택)" value={fbOpen.note} onChange={(ev) => setFbOpen({ ...fbOpen, note: ev.target.value })} aria-label="피드백 메모" />
        <div className="fbacts"><button className="ghost" onClick={() => setFbOpen(null)}>취소</button>
          <button className="btn sm pri" onClick={async () => { setDb(await api.sendFeedback(fbOpen.id, { kind: fbOpen.kind, date: DEMO_TODAY.md, why: fbOpen.why, note: fbOpen.note.trim() })); setFbOpen(null); }}>{FB_LABEL[fbOpen.kind]} 저장</button></div></div>
    );
    else bottom = (
      <div className="fb">
        <button onClick={async () => setDb(await api.sendFeedback(x.elderId, { kind: "확인", date: DEMO_TODAY.md }))} title="목록에서 빠져요. 새 신호 기록이 들어오면 다시 들어와요">확인함</button>
        <button onClick={() => setFbOpen({ id: x.elderId, kind: "수정", why: "", note: "" })} title="기록만 남아요. 순서는 다음 계산 때 점수대로 돌아가요">순서 바꿈</button>
        <button onClick={() => setFbOpen({ id: x.elderId, kind: "무시", why: "", note: "" })} title={`이번 주 일요일(${sundayOf(DEMO_TODAY.md)})까지 목록에서 빠져요. 긴급은 그대로 긴급 칸에 떠요`}>이번 주 제외</button>
      </div>
    );
    return (
      <div key={x.elderId} id={`activity-rank-${x.elderId}`} className={`li ${sel === x.elderId ? "on" : ""} ${f && f.kind !== "수정" ? "dim" : ""}${highlightFor(x.elderId, "rank") || highlightFor(x.elderId, "link")}`}>
        <button className="li-main" onClick={() => choose(x.elderId)}>
          <span className="li-side"><span className="rk">{no ?? "·"}</span><Image className="pf" src={avatarOf(x.elderId)} alt="" width={48} height={48} unoptimized /></span>
          <span className="li-c">
          <span className="t1"><b>{nameOf(x.elderId)}</b>{isNewcomer(e) && <span className="tag-new" title="새 대상자 · 평소 기록이 적어요">새</span>}{e.group === "중점" && <span className="tag-focus" title="중점돌봄군">중점</span>}<span className="score" title="채은 2단계 무게 · 식사량 기본 3점 × 이어진 주 배수 (가정 숫자)">{x.score == null ? "다음 주부터" : `${x.score}점`}</span><span className="t2">{mark}</span></span>
          <span className="why"><IconWhy /><span>{x.reason}</span></span>
          {no != null && no <= TOP_N && x.ai && <span className="ai-line"><span className="ai-tag" title={DEMO ? "예시 문장이에요 · 비서 2 연결 전" : "AI가 쓴 한 줄"}>AI</span>{x.ai}</span>}
          <span className="ev">{x.evidence}</span></span></button>
        {bottom}
      </div>
    );
  };
  // 서비스중인 분만 (처리 중(입원)·중지·사후관리는 소식 칸으로). [확인함]·[이번 주 제외]를 누른 분은 빠져요 ([순서 바꿈]은 그대로)
  const inList = db.today.filter((x) => svcOf(byId(x.elderId)) === "서비스중");
  const out = (id: string) => { const f = db.feedback[id]; return Boolean(f && (f.kind === "확인" || (f.kind === "무시" && !lt(f.until ?? DEMO_TODAY.md, DEMO_TODAY.md)))); };
  const active = inList.filter((x) => !out(x.elderId));
  const done = inList.filter((x) => out(x.elderId));
  const shownRank: Record<string, number> = Object.fromEntries(active.map((x, i) => [x.elderId, i + 1]));
  // 맨 위 고정: 연락 안 됨 2회 (1시간 뒤 다시 시도도 실패). [간접 확인됨]을 누르거나 연락이 되면 내려가요
  const ncRow = (n: Dashboard["noContact"][number]) => (
    <div key={`nc-${n.elderId}`} id={`activity-contact-${n.elderId}`} className={`li nc ${sel === n.elderId ? "on" : ""}${highlightFor(n.elderId, "contact")}`}>
      <button className="li-main" onClick={() => choose(n.elderId)}>
        <span className="li-side"><span className="rk nc-rk">!</span><Image className="pf" src={avatarOf(n.elderId)} alt="" width={48} height={48} unoptimized /></span>
        <span className="li-c">
          <span className="t1"><b>{nameOf(n.elderId)}</b>{byId(n.elderId).group === "중점" && <span className="tag-focus">중점</span>}<span className="nc-lab">연락 안 됨 {n.tries.length}회 · 보호자 확인 필요</span></span>
          <span className="ev">{n.tries.map((t, i) => `${t} ${i ? "다시 걸었는데 안 받음" : "전화 안 받음"}`).join(" → ")} · 다시 걸기 간격 1시간 (기관 설정값)</span>
          {n.last && <span className="ev nc-last">지난번: {n.last}</span>}</span></button>
      {ncOpen === n.elderId ? (
        <div className="fbbox"><div className="lab">누구에게 확인했나요?</div>
          <div className="chips">{NC_WHO.map((w) => <button key={w} className="chip sm" onClick={async () => { setDb(await api.settleNoContact(n.elderId, "간접 확인됨", w)); setNcOpen(null); }}>{w}</button>)}</div>
          <div className="fbacts"><button className="ghost" onClick={() => setNcOpen(null)}>취소</button></div></div>
      ) : (
        <div className="fb"><button onClick={() => setNcOpen(n.elderId)}>간접 확인됨</button>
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
  // 일정 요약 한 줄: 이번 주(월~일) 종류별 건수 + 기한 지남 · 0건인 종류는 빼요 (B 요구사항 버전 2 G)
  const sun = sundayOf(DEMO_TODAY.md), mon = addDays(sun, -6);
  const weekCases = cases.filter((c) => !c.overdue && !checkedOf(c) && !lt(c.date, mon) && !lt(sun, c.date));
  const overdue = cases.filter((c) => c.overdue).length;
  const weekLine = [...Object.entries(weekCases.reduce<Record<string, number>>((m, c) => ({ ...m, [c.kind.replace(" 도래", "")]: (m[c.kind.replace(" 도래", "")] || 0) + 1 }), {})).map(([k, v]) => `${k} ${v}건`), ...(overdue ? [`기한 지남 ${overdue}건`] : [])].join(" · ");

  /* ---------- D. 상세 (작은 탭 3개: 기록·확인 요청 / 권장 다음 행동 / 연계 추천) ---------- */
  const detail = (e: Elder) => {
    const hasRecords = e.records.length > 0;
    const mx = db.today.find((m) => m.elderId === e.id), em = db.emergencies.find((z) => z.elderId === e.id && z.status !== "오분류");
    // D-3 확인 요청: 주제는 A 항목 12개. 같은 주제에 답을 받았으면(모르겠어요 빼고) 버튼 대신 지난 답, 답이 안 왔으면 "답 기다리는 중"
    const topic = reqTopic;
    const stOf = (t: string) => { const k = `${e.id}|${t}`, a = db.answers?.[k]; return db.requests[k] ? "답 기다리는 중" : a && a.text !== "모르겠어요" ? `${a.date}${a.at ? ` ${a.at}` : ""} 답: ${a.text}` : ""; };
    const opens = Object.values(db.requests).filter((r) => r.elderId === e.id);
    const causeKnown = Boolean(e.cause && e.cause !== "모르겠어요");
    const last = memos(e).slice(-1)[0];
    let ask;
    if (em) ask = <div className="srmsg" style={{ fontSize: 13.5 }}>긴급 건이에요. 확인 요청 대신 <b>전화로 확인</b>해요. (긴급 11가지에는 확인 요청 버튼이 없어요)</div>;
    else ask = (
      <>
        {causeKnown ? <div className="cause"><IconCheck /><div><b>원인: {e.cause}</b><span className="muted">생활지원사가 답했어요 · 연계 추천에 이어져요</span></div></div>
          : <div className="cause" style={{ background: "var(--bg)" }}><IconWhy /><div><b>원인: {e.cause === "모르겠어요" ? "생활지원사도 “모르겠어요”라고 답했어요" : "아직 기록이 없어요"}</b><span className="muted">그래서 확인 요청을 보낼 수 있어요</span></div></div>}
        {opens.map((r) => (
          <div key={r.topic} className="req"><b>확인 요청 · {r.topic} · {r.date} · 답 기다리는 중</b>{r.note && <span className="muted">덧붙인 말: &ldquo;{r.note}&rdquo;</span>}
            {DEMO && <span className="demo-ans"><small>시연용 · 생활지원사 답이 온 것처럼:</small>{DEMO_ANSWERS.map((a) => <button key={a} className="chip sm" onClick={async () => setDb(await api.answerRequest(e.id, r.topic, a))}>{a}</button>)}</span>}</div>
        ))}
        {/* 확인 요청에 온 답: 생활지원사가 고르거나 말한 글 그대로 (12/14 은혜) · 어디에 저장할지는 은혜·채은이 정하는 중 */}
        {Object.entries(db.answers ?? {}).filter(([k]) => k.startsWith(`${e.id}|`)).map(([k, a]) => (
          <div key={k} className="req ans"><b>확인 요청 답 · {k.split("|")[1]} · {a.date}{a.at && ` ${a.at}`}</b><span>&ldquo;{a.text}&rdquo;</span></div>
        ))}
        <div className="topics" role="group" aria-label="확인 요청 주제 12개">{TOPICS.map((t) => { const st = stOf(t); return <button key={t} className={`chip sm ${topic === t ? "on" : ""}`} disabled={Boolean(st)} title={st || `${t} 확인 요청`} onClick={() => setReqTopic(t)}>{t}{st && <small> · {st}</small>}</button>; })}</div>
        {reqOpen === e.id ? (
          <div className="req"><div className="lab">주제: {topic} · 자동으로 붙는 내용 (이미 아는 것)</div>
            <ul className="known"><li>{nameOf(e.id)} ({e.id}) · {e.group}돌봄군 · {guOf(e)} {e.dong}</li>{mx && <li>{mx.reason}</li>}{last && <li>{last.date} 기록: &ldquo;{last.text}&rdquo;</li>}<li>원인: {causeKnown ? e.cause : e.cause === "모르겠어요" ? "생활지원사도 모름" : "기록 없음"}</li></ul>
            <input maxLength={80} value={reqNote} onChange={(ev) => setReqNote(ev.target.value)} placeholder="더 묻고 싶은 것 (선택) 예: 치아 상태도 봐 주세요" aria-label="더 묻고 싶은 것" />
            {reqError && <div className="srmsg">{reqError}</div>}
            <div className="fbacts"><button className="ghost" onClick={() => setReqOpen(null)}>취소</button>
              <button className="btn sm pri" onClick={async () => {
                try { setDb(await api.sendCheckRequest({ elderId: e.id, topic, note: reqNote.trim(), date: DEMO_TODAY.md })); setReqOpen(null); setReqNote(""); }
                catch { setReqError("요청을 보내지 못했어요. 쓴 내용은 남아 있어요."); }
              }}>생활지원사 {e.worker}에게 보내기</button></div>
            <span><span className="badge asm">가정</span> <span className="muted">생활지원사 화면에서 요청을 받고 답하는 기능은 A 확인 필요</span></span>
          </div>
        ) : <button className="btn sm pri" style={{ alignSelf: "flex-start", padding: "0 16px" }} disabled={Boolean(stOf(topic))} onClick={() => { setReqError(""); setReqOpen(e.id); }}>생활지원사에게 확인 요청 · {topic}</button>}
      </>
    );
    const reqDisabled = em ? "긴급은 전화로" : "";
    const TABS = [["rec", "기록 · 확인 요청"], ["next", "권장 다음 행동"], ["link", "연계 추천"], ["draft", "재사정 초안"]] as const;
    // D-0 한 장 정리 (B 요구사항 버전 3): 6줄, 비어 있는 줄은 숨김
    const ems = db.emergencies.filter((z) => z.elderId === e.id && z.status !== "오분류" && daysSince(z.at.split(" ")[0]) <= 28);
    const myCases = cases.filter((c) => c.elderId === e.id);
    const checks = [
      ...opens.map((r) => `확인 요청 답 기다림 (${r.topic})`),
      ...(mx && !causeKnown && !opens.length ? ["달라진 이유 (아직 모름)"] : []),
      ...(e.afterCheck ? ["퇴원 후 상황"] : []),
      ...(em && !em.status ? ["긴급 처리"] : []),
    ];
    const sheet: [string, ReactNode][] = [
      ["가족·욕구", [e.fam, e.needs?.length ? `욕구: ${e.needs.join(" · ")}` : ""].filter(Boolean).join(" · ")],
      ["비상연락", e.sos ? <>{e.sos} <small className="dm">더미</small></> : ""],
      ["최근 4주 변화", [mx?.reason, ...ems.map((z) => `긴급 ${z.type} (${z.at.split(" ")[0]})`), e.afterNote ? `퇴원 후: ${e.afterNote}` : ""].filter(Boolean).join(" · ")],
      ["확인할 것", checks.join(" · ")],
      ["연계 진행 중", (e.links ?? []).length ? (e.links ?? []).map((l) => (
        <span key={l.kind} className="sh-link">{l.state === "진행" ? `${l.org} (${l.date} 채택)` : `${l.kind} (${l.date} 확인 — 이미 받고 계심)`}
          <button className="link" onClick={async () => setDb(await api.saveLinks(e.id, (e.links ?? []).filter((z) => z.kind !== l.kind), e.rejected ?? [], `연계 끝남 · ${l.kind}`))}>연계 끝남</button></span>)) : ""],
      ["다가오는 일정", myCases.map((c) => `${c.kind.replace(" 도래", "")} ${c.date}${c.overdue ? " (기한 지남)" : ""}`).join(" · ")],
    ];
    return (
      <div key={`det-${flashKey}`} id="activity-detail" className={`panel det ${fromTown ? "det-flash" : ""}${highlightFor(e.id, "record")}`}>
        {fromTown && <button className="det-back" onClick={() => setTab("town")}>← 지도로 돌아가기 ({fromTown})</button>}
        <div className="dhead"><Image className="av av-img" src={avatarOf(e.id)} alt="" width={48} height={48} unoptimized /><div><b>{nameOf(e.id)}</b><span className="muted">{e.id}{e.age ? ` · ${e.age}세 ${e.sex ?? ""}` : ""} · {e.group}돌봄군 · {guOf(e)} {e.dong} · 담당 생활지원사 {e.worker}</span></div>
          <div style={{ marginLeft: "auto", display: "flex", gap: 6, flexWrap: "wrap" }}><span className={`badge ${svcOf(e) === "서비스중" ? "gray" : "brand"}`}>{svcOf(e)}{e.svcNote ? ` · ${e.svcNote}` : ""}</span><button className="up-btn" onClick={() => setReg({ elderId: e.id, from: null })} title="기록을 읽다가 긴급이 보이면 눌러요. 긴급 직접 등록 창이 이 어르신으로 채워진 채 열려요">긴급으로 올리기</button>{em && <span className="badge attn">긴급 처리 중</span>}{mx && shownRank[e.id] && <span className="badge brand">오늘의 목록 {shownRank[e.id]}위</span>}</div></div>
        <div className="sheet" aria-label="한 장 정리"><b className="sh-t">한 장 정리</b>
          {sheet.filter(([, v]) => v !== "" && v != null).map(([k, v]) => <div key={k} className={`sh-row ${k === "확인할 것" ? "chk" : ""}`}><span>{k}</span><div title={typeof v === "string" ? v : undefined}>{v}</div></div>)}</div>
        {(e.neglectSignals ?? []).length > 0 && (
          <div className="neglect" role="note">
            <b>자기방임 의심 <small>(판정 아님)</small></b>
            {e.neglectSignals!.map((x, i) => (
              <div key={i} className="ng-row"><span className="ng-d">{ymd(x.날짜)}</span>
                <span>근거 메모 &ldquo;{x.근거}&rdquo;{x.비교한_기록.length > 0 && <small> · 비교한 기록 {x.비교한_기록.map(ymd).join(", ")}</small>}</span></div>
            ))}
            <span className="muted">전담복지사가 직접 확인해 주세요</span>
          </div>
        )}
        {isNewcomer(e) && <div className="newcomer"><span className="tag-new">새</span>새 대상자 — 개시 {e.start} ({daysSince(e.start!)}일째). 평소 기록이 적어 비교가 어려워요</div>}
        <div className="dtabs" role="tablist" aria-label="어르신 상세">
          {TABS.map(([k, n]) => <button key={k} role="tab" aria-selected={dtab === k} className={dtab === k ? "on" : ""} onClick={() => { setDtab(k); if (k === "link") setNewLinks((ids) => ids.filter((id) => id !== e.id)); }}>{n}{k === "link" && newLinks.includes(e.id) && <span className="activity-dot w03" aria-label="새 추천" />}</button>)}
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
                <div className="alert"><small>비서 1 태그 칸 (은혜 태그 구조)</small>상태 10가지 · 달라짐 · 변화한 점 · 체크해야 할 점은 이 기록들에 아직 없어요. 비서 1이 채우면 여기에 눈에 띄게 보여요</div>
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
                // [상담 준비]: "방문 상담" 옆 · 서비스중인 분만 · 긴급 칸에 올라 있는 분은 버튼 없음
                if (n === "방문 상담" && svcOf(e) === "서비스중" && !db.emergencies.some((z) => z.elderId === e.id && !z.status)) {
                  const k = `${e.id}|${n}`, on = acts[k];
                  return (
                    <span key={n} className="next-pair">
                      <button className={on ? "sel" : ""} onClick={() => setActs({ ...acts, [k]: !on })}>{on ? "✓ " : ""}{n}</button>
                      <button className="prep-btn" disabled={prep?.id === e.id && prep.st === "load"} onClick={async () => {
                        setPrep({ id: e.id, st: "load", qs: [] });
                        try { const qs = await api.visitQuestions(e); setPrep({ id: e.id, st: "ok", qs }); } catch { setPrep({ id: e.id, st: "fail", qs: [] }); }
                      }}>상담 준비</button>
                    </span>
                  );
                }
                const k = `${e.id}|${n}`, on = acts[k];
                return <button key={n} className={on ? "sel" : ""} onClick={() => setActs({ ...acts, [k]: !on })}>{on ? "✓ " : ""}{n}</button>;
              })}</div>
              {prep?.id === e.id && (
                <div className="prep" aria-live="polite">
                  <div className="prep-h"><span className="ai-tag">AI</span><b>만나서 여쭤볼 질문</b></div>
                  {prep.st === "load" ? <p className="muted">AI가 기록을 읽고 있어요…</p>
                    : prep.st === "fail" ? <p className="muted">질문을 만들지 못했어요. 최근 기록을 봐 주세요</p>
                    : !prep.qs.length ? <p className="muted">최근 4주에 달라진 기록이 없어요</p>
                    : <ol>{prep.qs.map((x) => <li key={x.q}><b>{x.q}</b><span className="muted">근거: {x.why}</span></li>)}</ol>}
                  {prep.st === "ok" && prep.qs.length > 0 && <p className="prep-foot">AI가 만든 질문이에요. 근거를 함께 봐 주세요{DEMO && " · 예시 모드는 기록 글에서 뽑은 예시예요"}</p>}
                </div>
              )}</div>
          )}
          {dtab === "link" && (hasRecords ? recommend(e) : <div className="box muted">기록이 쌓이면 연계 추천을 보여 줘요</div>)}
          {dtab === "draft" && draft(e)}
        </div>
      </div>
    );
  };

  /* ---------- G. 재사정 초안 (B 요구사항 버전 3 · 채은 12/14 메시지) ----------
     문항마다: 문항 · 작년 답 · 표시 · 시작 기록 → 최근 기록. 표시는 5가지(나빠진 기록 있음 / 나빠졌다가 돌아옴 / 좋아진 기록 있음 / 달라진 기록 있음 / 참고).
     지금 더미 기록에는 태그(문항 번호)가 아직 없어서 "아직 태그를 붙이지 않은 기록이에요" 한 줄 + 접힌 칸만 보여요. 점수 칸은 비워요 */
  const draft = (e: Elder) => {
    const notes = e.records.filter((r) => r.meal === "소량" || /약.{0,6}(안 드|거르|남아)/.test(r.text));
    const c = cases.find((x) => x.elderId === e.id && x.kind === "재사정 도래");
    return (
      <div className="draft">
        <div className="basis"><IconCalendar />기준: {e.first ? `${e.firstYear ?? ""}${e.firstYear ? "/" : ""}${e.first}` : "첫 기록"} ~ {DEMO_TODAY.md} 기록 · 평소와 비교한 표시예요 · 점수는 면접 뒤 전담복지사가 매겨요</div>
        {c && <div className="muted">재사정 {c.date}{c.overdue ? " · 기한 지남" : ""}{c.note ? ` · ${c.note}` : ""}</div>}
        <div className="box">아직 태그를 붙이지 않은 기록이에요 <span className="muted">(비서 1이 기록에 문항 번호를 붙이면 문항마다 나빠짐·돌아옴 표시가 생겨요)</span></div>
        <details className="dr-grp"><summary>기록 없는 문항 {SURVEY_Q.length}개 · 면접 때 확인</summary>
          <table className="dr-t"><thead><tr><th>문항</th><th>작년 답</th><th>표시</th><th>점수</th></tr></thead><tbody>
            {SURVEY_Q.map(([q, n], i) => <tr key={q}><td><b>{q}</b> {n}</td><td>{e.survey?.[i] ? e.survey[i].replace(/;/g, ", ") : "—"}</td><td className="muted">기록 없음 → 면접 때 확인</td><td className="dr-score" aria-label="점수 (비워 둠)" /></tr>)}
          </tbody></table></details>
        <details className="dr-grp"><summary>문항에 안 붙은 기록 {notes.length}개 (식사량·약 거름)</summary>
          <ul>{notes.map((r, i) => <li key={i}><b>{r.date}</b> {r.meal ? `식사량 ${r.meal} · ` : ""}&ldquo;{r.text.length > 60 ? `${r.text.slice(0, 60)}…` : r.text}&rdquo; <span className="badge gray">참고</span></li>)}</ul>
          <small className="muted">최근 기록 {e.records.length}건 중에서 골랐어요</small></details>
      </div>
    );
  };

  /* ---------- F. 연계 추천 (B 요구사항 버전 2 F절: 이유 → 이어질 도움 → 카드 최대 3장 · 결정은 전담복지사) ---------- */
  const LK_LABEL: Partial<Record<LinkKind, string>> = { 생활지원: "푸드뱅크·푸드마켓", 특화: "정신건강복지센터", 사회참여: "경로당·복지관" };
  const linkCard = (e: Elder, k: LinkKind, cause: string, memo?: string) => { // memo: 자기방임(술·약) 카드의 근거 메모 (카드에 "자기방임" 낱말은 안 써요 · 채은 12/14)
    const mx = db.today.find((m) => m.elderId === e.id), gu = guOf(e);
    const place = usualPlace(e);
    // 사회참여: 같은 동 경로당 + 같은 구 복지관 (평소 다니던 종류는 빼요) · 그 밖: 같은 구 기관 + 대구 전체 1곳 기관
    const local: Inst[] = k === "사회참여"
      ? [...(place === "경로당" ? [] : (ORGS[e.dong] || []).map((o) => ({ name: o.name, addr: o.address }))), ...(place === "복지관" ? [] : WELFARE.map((o) => ({ name: o.name, addr: o.address })))]
      : INST[gu]?.[k] ?? [];
    const wide = WIDE[k] ?? [], insts = [...local].sort((a, b) => a.name.localeCompare(b.name, "ko")), all = [...insts, ...wide];
    const other = k === "장기요양";
    const recs = memos(e).slice(-6), q = recs[recs.length - 1];
    const ad = adopt?.id === e.id && adopt.kind === k ? adopt : null, rj = reject?.id === e.id && reject.kind === k ? reject : null;
    const save = async (links: LinkRec[], rejected: string[], note: string) => { setDb(await api.saveLinks(e.id, links, rejected, note)); setAdopt(null); setReject(null); };
    return (
      <div key={k} className={`lk ${other ? "other" : ""}`}>
        <div className="lk-h"><b>■ {k.replace(" · ", " (")}{k.includes(" · ") ? ")" : ""}</b>
          <span className="lk-org">{all.length === 1 ? <>{all[0].name} · {all[0].tel}</> : <>{gu} {LK_LABEL[k] ?? "기관"} {insts.length}곳{wide.length ? ` + 대구 전체 ${wide.length}곳` : ""}</>}</span></div>
        {other
          ? <div className="lk-f7">타 서비스 연계: ☑ 의뢰 필요 → {insts[0]?.name.split(" ")[0] ?? "공단 지사"} / 장기요양 인정 신청</div>
          : <div className="lk-f7">{F7[k]}{k === "특화" && insts[0] ? ` · 제공자 ${insts[0].name}` : ""}</div>}
        <div className="lk-ai"><span className="ai-tag">AI</span> 목표·상세: <span className="ai">AI 문장 자리</span> <span className="muted">비서 3 연결 전 · 실패하면 &ldquo;AI 문장 없음 — 근거 기록 보기&rdquo;</span></div>
        {memo != null
          ? <div className="lk-ev"><b>이유:</b> {cause}<span className="q">근거 메모 &ldquo;{memo}&rdquo;</span></div>
          : <div className="lk-ev"><b>근거:</b> {mx ? mx.reason.replace(/ \(.*\)$/, "") : "최근 기록"} · 이유: {cause}{q && <span className="q">{q.date} &ldquo;{q.text.length > 46 ? `${q.text.slice(0, 46)}…` : q.text}&rdquo;</span>}</div>}
        {other && <ul className="lk-warn"><li>어르신 동의가 필요해요 (사업안내 54쪽)</li><li>등급을 받으시면 노인맞춤돌봄과 함께 이용할 수 없어요 (사업안내 5쪽)</li>{e.group === "일반" && <li>돌봄군 전환(일반 → 중점)도 함께 검토해 보세요</li>}</ul>}
        {k === "특화" && (memo != null || /술|음주|약을 너무|과다/.test(`${cause} ${q?.text ?? ""}`)) && <div className="lk-warn1">알코올 상담 여부는 센터에 확인</div>}
        {k === "사회참여" && (e.group === "일반"
          ? <div className="facts"><div>일반돌봄군 한도<b>월 16시간 미만</b></div><div>현재 계획<b>12시간 <span className="dm">더미</span></b></div><div>남은 여유<b>약 4시간</b></div></div>
          : <div className="alert"><small>확인 필요 · B</small>중점돌봄군 시간 기준을 받으면 판단용 사실을 보여 줘요</div>)}
        {k === "건강지원 · 치매안심센터" && <details className="lk-more"><summary>▸ 프로그램 보기</summary><p>프로그램 목록 자료는 아직 없어요 · 안내 전 센터에 확인 ({insts[0]?.basis})</p></details>}
        {ad ? (
          <div className="fbbox"><div className="lab">{all.length > 1 ? "연계할 기관 한 곳을 골라요" : "이 기관으로 연계를 진행해요"}</div>
            {all.length > 1 && <div className="chips">{all.map((o) => <button key={o.name} className={`chip sm ${ad.org === o.name ? "on" : ""}`} onClick={() => setAdopt({ ...ad, org: o.name })}>{o.name}</button>)}</div>}
            <div className="fbacts"><button className="ghost" onClick={() => setAdopt(null)}>취소</button>
              <button className="btn sm pri" disabled={!ad.org} onClick={() => save([...(e.links ?? []), { kind: k, org: ad.org, date: DEMO_TODAY.md, state: "진행" }], e.rejected ?? [], `연계 채택 · ${k} · ${ad.org}`)}>채택</button></div></div>
        ) : rj ? (
          <div className="fbbox"><div className="lab">거절 이유</div>
            <div className="chips">{REJECT_WHY.map((w) => <button key={w} className={`chip sm ${rj.why === w ? "on" : ""}`} onClick={() => setReject({ ...rj, why: w })}>{w}</button>)}</div>
            {rj.why === "기타" && <input maxLength={40} value={rj.etc} onChange={(ev) => setReject({ ...rj, etc: ev.target.value })} placeholder="직접 쓰기" aria-label="거절 이유 직접 쓰기" />}
            <div className="fbacts"><button className="ghost" onClick={() => setReject(null)}>취소</button>
              <button className="btn sm pri" disabled={!rj.why || (rj.why === "기타" && !rj.etc.trim())} onClick={() => rj.why === "이미 받고 계심"
                ? save([...(e.links ?? []), { kind: k, date: DEMO_TODAY.md, state: "이미" }], e.rejected ?? [], `연계 거절 · ${k} · 이미 받고 계심`)
                : save(e.links ?? [], [...(e.rejected ?? []), k], `연계 거절 · ${k} · ${rj.why === "기타" ? rj.etc.trim() : rj.why}`)}>거절 저장</button></div></div>
        ) : (
          <div className="fbacts lk-btns"><button className="btn sm pri" onClick={() => setAdopt({ id: e.id, kind: k, org: all.length === 1 ? all[0].name : "" })}>채택</button>
            <button className="btn sm" onClick={() => setReject({ id: e.id, kind: k, why: "", etc: "" })}>거절</button></div>
        )}
        <details className="lk-more"><summary>▸ 더 보기 · 근거 기록 모두 · 주소 · 자료 기준일</summary>
          <ul className="lk-recs">{recs.map((r, i) => <li key={i}>{r.date} {r.way ?? ""} &ldquo;{r.text}&rdquo;</li>)}</ul>
          <ul className="lk-insts">{all.map((o) => <li key={o.name}><b>{o.name}</b>{o.tel && ` · ${o.tel}`}{o.addr ? ` · ${o.addr}` : " · 주소 미확인 (지도 핀 없음)"}{o.basis && <small> ({o.basis})</small>}</li>)}</ul>
        </details>
      </div>
    );
  };
  const recommend = (e: Elder) => {
    const mx = db.today.find((m) => m.elderId === e.id);
    const emOpen = db.emergencies.some((z) => z.elderId === e.id && !z.status);
    // 아침에 미리 만든 분 = 아침 목록 위 8명 (낮에 새로 올라온 분·9위 아래·처리 전 긴급은 [연계 추천 보기]를 누를 때 만들어요)
    const premade = Boolean(mx && mx.rank <= TOP_N && !mx.up && !mx.fresh && !mx.back && !emOpen);
    const st = premade ? "done" : made[e.id];
    const causeKnown = Boolean(e.cause && e.cause !== "모르겠어요");
    const plan = planFor(causeKnown ? e.cause! : null);
    // 연계를 채택한 날보다 뒤에 "소량" 기록이 또 들어왔으면 = 연계 중인데 다시 나빠짐
    const lastLow = [...e.records].reverse().find((r) => r.meal === "소량")?.date;
    const linking = (e.links ?? []).filter((l) => l.state === "진행" && lastLow && lt(l.date, lastLow));
    // 카드 고르기 (채은 12/14): ① 이유 버튼 카드 → ② 2주 이상 나빠짐 카드 (기억·인지 → 치매안심센터, 기분·정서 → 특화)
    //   → ③ 자기방임 의심 중 술·약 때문인 분만 특화. 같은 카드는 한 장만 · 모두 합쳐 3장까지
    const streak = (item: string) => (e.worseStreaks ?? []).find((s) => s.항목 === item && s.주 >= 2);
    const drink = (e.neglectSignals ?? []).filter((x) => x.술약).at(-1);
    const picks: { k: LinkKind; why: string; memo?: string }[] = [];
    const add = (k: LinkKind, why: string, memo?: string) => { if (!picks.some((p) => p.k === k)) picks.push({ k, why, memo }); };
    if (causeKnown) plan.kinds.forEach((k) => add(k, e.cause!));
    const sMem = streak("기억·인지"), sMood = streak("기분·정서");
    if (sMem) add("건강지원 · 치매안심센터", `기억·인지 ${sMem.주}주 연속 나빠짐`);
    if (sMood) add("특화", `기분·정서 ${sMood.주}주 연속 나빠짐`);
    if (drink) add("특화", `전담복지사 확인이 필요한 기록 (${ymd(drink.날짜)})`, drink.근거);
    const usable = picks.filter((p) => !(e.rejected ?? []).includes(p.k) && !(e.links ?? []).some((l) => l.kind === p.k));
    const special = e.special && usable.some((p) => p.k === "특화");
    const cards = usable.filter((p) => !(special && p.k === "특화")).slice(0, 3);
    const extra = cards.length > 0 || special; // 이유를 몰라도 2주 나빠짐·술약 카드가 있으면 보여 줘요
    // [장기요양 추천 보기]는 거동·낙상이나 위생·일상생활이 2주 이상 나빠진 분만 (채은 12/14)
    const ltcOk = Boolean(streak("거동·낙상") || streak("위생·일상생활"));
    const askBtn = <div className="lk-ask">이유를 아직 몰라요 → <button className="btn sm pri" onClick={() => { setDtab("rec"); setReqTopic("식사량"); setReqError(""); setReqOpen(e.id); }}>확인 요청</button></div>;
    let body: ReactNode;
    if (!st) body = <button className="btn sm pri lk-make" onClick={() => { setMade({ ...made, [e.id]: "wait" }); setTimeout(() => setMade((m) => ({ ...m, [e.id]: "done" })), 1600); }}>연계 추천 보기</button>;
    else if (st === "wait") body = <div className="box muted lk-wait">추천을 만드는 중이에요…</div>;
    else if (linking.length) body = <div className="alert"><small>연계 중</small>연계 중인데 다시 나빠졌어요 — 연계 상황을 확인해 보세요</div>;
    else if (!mx && !causeKnown && !extra) body = <div className="box muted">최근 평소와 달라진 기록이 없어요</div>;
    else if (!causeKnown && !extra) body = askBtn;
    else body = (
      <>
        {!causeKnown && askBtn}
        {causeKnown && plan.action && <div className="lk-act"><b>할 일:</b> {plan.action} <span className="muted">(연계 카드가 아니라 전담복지사가 직접 확인하는 일)</span></div>}
        {causeKnown && plan.none && <div className="box muted">이유 &ldquo;{e.cause}&rdquo;는 연계로 이어지지 않는 이유예요 (채은 표)</div>}
        {special && <details className="lk-line"><summary>특화지원 받는 중 — 정신건강복지센터 연계가 필요한지 특화지원 담당과 함께 살펴보세요 ▸ 더 보기</summary>{(INST[guOf(e)]?.특화 ?? []).map((o) => <p key={o.name}>{o.name} · {o.tel}</p>)}</details>}
        {cards.length > 0 && <div className="lk-cards">{cards.map((p) => linkCard(e, p.k, p.why, p.memo))}</div>}
      </>
    );
    return (
      <div className="frec">
        <div className="basis"><IconPin />추천은 후보예요. 의뢰는 어르신 동의를 받은 뒤 해요 · 거리가 아니라 같은 동·구 기준입니다</div>
        {e.social && <div className="lk-usual"><b>평소:</b> {e.social} <span className="muted">(상담지 사회참여)</span></div>}
        {body}
        {st === "done" && ltcOk && (ltc[e.id]
          ? <div className="lk-cards">{linkCard(e, "장기요양", [streak("거동·낙상"), streak("위생·일상생활")].filter(Boolean).map((x) => `${x!.항목} ${x!.주}주 연속 나빠짐`).join(" · "))}</div>
          : <button className="link lk-ltc" onClick={() => setLtc({ ...ltc, [e.id]: true })}>장기요양 추천 보기 (자동 추천에는 안 나와요)</button>)}
        {DEMO && causeKnown && <details className="lk-demo"><summary>시연용 · 다른 이유로 바꿔 보기</summary><div className="chips">{DEMO_ANSWERS.filter((a) => a !== "모르겠어요").map((a) => <button key={a} className="chip sm" onClick={async () => setDb(await api.answerRequest(e.id, "식사량", a))}>{a}</button>)}</div></details>}
      </div>
    );
  };

  const modalEm = db.emergencies.find((x) => x.id === modal && x.form13);
  const selected = sel ? db.elders.find((x) => x.id === sel) : null;
  const open = db.emergencies.filter((x) => !x.status).length;
  const reqCount = Object.keys(db.requests).length;
  const kpis: { key: string; lab: string; num: number; unit: string; sub: string; icon: ReactNode; attn?: boolean; go: () => void }[] = [
    { key: "em", lab: "긴급 · 처리 전", num: open, unit: "건", sub: live ? `들어온 긴급 ${live}건 중` : "지금 들어온 긴급은 없어요", icon: <IconWarn />, attn: open > 0, go: () => setTab("em") },
    { key: "today", lab: "오늘의 목록 · 남은 분", num: active.length, unit: "명", sub: `신호 있는 분 ${inList.length}명 · 확인함·제외 ${done.length}명`, icon: <IconList />, go: () => { setTab("today"); scrollTo("todaylist"); } },
    { key: "req", lab: "확인 요청 · 답 기다림", num: reqCount, unit: "건", sub: "생활지원사에게 보낸 것", icon: <IconSend />, go: () => { setTab("today"); scrollTo("todaylist"); } },
  ];

  return shell(
    <>
      <div className="activity-notices" aria-live="polite" aria-relevant="additions">
        {notices.map((entry) => <button key={entry.id} className={`activity-notice w${entry.who}`} title={entry.text} onClick={() => openActivity(entry)}>
          <b>{WHO[entry.who][1]}</b><span>{entry.text}</span><span aria-hidden="true">›</span>
        </button>)}
      </div>
      {/* 요약 카드 3개 (기록 끊긴 분은 12/11 지움): 숫자는 모두 가상 데이터에서 센 값이에요 */}
      <div className="kpis">
        {kpis.map((k) => (
          <button key={k.key} className={`kpi kpi-${k.key} ${k.attn ? "attn" : ""}`} onClick={k.go} title={k.sub}>
            <span className="k-ic">{k.icon}{k.key === "today" && notices.some((x) => ["contact", "rank"].includes(activityTarget(x))) && <span className="activity-dot w02" aria-label="새 활동" />}</span>
            <span className="k-tx"><span className="k-lab"><b>{k.lab.split(" · ")[0]}</b><small>{k.lab.split(" · ")[1]}</small></span><span className="k-num">{k.num}<small>{k.unit}</small></span><span className="k-sub">{k.sub}</span></span>
          </button>
        ))}
        {/* AI 비서는 숫자칸 아래 (혜림 12/14) */}
        <CareAssistantPanel entries={db.log.filter((entry) => shown.includes(entry.id))}
          working={highlights.at(-1)} building={Boolean(build)} open={logOpen} setOpen={setLogOpen}
          target={activityTarget} onSelect={openActivity} />
      </div>

      {tab === "today" && (
        <div className={`board ${dtab === "link" && selected ? "link-mode" : ""}`}>
          {/* 1열: 오늘의 목록 + 소식 (긴급은 12/14 따로 페이지로) */}
          <div className="bcol">

            {/* 1열 아래: 오늘의 목록 (12/11 긴급 밑으로 · 전체 2칸 레이아웃) */}
            <div className="panel list-card" id="todaylist">
              <div className="ph"><h3>오늘의 목록</h3><span className="muted">{db.builtAt} 기준 · 기록이 들어오면 그분만 다시 계산</span>
                <button className="replay" onClick={replay} disabled={Boolean(build)} title="비서 2가 아침 8시에 목록을 만드는 과정을 다시 보여 줘요">▶ 아침 8시 만들기 다시 보기</button></div>
              <div className="todo-line">점수 = 채은 2단계 무게 (가정 숫자) · 지금 데이터에서 쓸 수 있는 신호는 식사량뿐이에요 (비서 1 태그 칸이 아직 비어 있음)</div>
              {build ? buildView() : <div key={`rp-${replayKey}`} className={`cscroll li-list ${replayKey ? "replayed" : ""}`}>
                {db.noContact.filter((n) => n.tries.length >= 2 && !n.done && svcOf(byId(n.elderId)) === "서비스중").map(ncRow)}
                {active.length ? (more ? active : active.slice(0, TOP_N)).map((x, i) => <div key={x.elderId} className="li-wrap" style={{ ["--i" as string]: i + 1 }}>{liRow(x, i + 1)}</div>) : <div className="box muted">{db.today.length ? "모두 확인했어요" : `평소와 달라진 기록이 있는 분이 없어요 (${(db.builtAt.split(" ")[1] ?? "").replace(":", "시 ")}분 기준)`}</div>}
                {active.length > TOP_N && <button className="more-btn" onClick={() => setMore(!more)}>{more ? "▲ 위 8명만 보기" : `▼ 더 보기 (${active.length - TOP_N}명 더)`}</button>}
                {done.length > 0 && <details className="donegrp"><summary>확인함 · 이번 주 제외 {done.length}명 · 목록에서 빠짐</summary>{done.map((x) => liRow(x))}</details>}
              </div>}
            </div>

            {/* C. 중지·사후관리 소식 (오늘의 목록 아래, 순위 없음) */}
            <section className="panel news-card" id="activity-news" aria-label="중지·사후관리 소식">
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
                      {n.missWeek && <span className="badge attn nw-miss">이번 주 연락 안 됨</span>}
                      {n.due && <span className="nw-due">기한 {n.due}</span>}
                      {svcOf(e) === "사후관리" && <button className="link" onClick={() => { choose(n.elderId); setDtab("link"); }}>연계 추천 보기</button>}
                      {svcOf(e) !== "사후관리" && svcOf(e) !== "서비스중" && <button className="link" title="서비스중으로 바꾸고, 오늘의 목록 계산에 바로 다시 들어가요" onClick={async () => (/입원/.test(e.svcNote ?? "") || svcOf(e) === "처리 중(입원)" ? setResumeOpen({ id: n.elderId, text: "" }) : setDb(await api.resumeService(n.elderId)))}>재개</button>}
                      {/퇴원/.test(n.text) && <span className="nw-guide">통합돌봄 신청은 어르신이나 가족이 {e.dong} 행정복지센터 또는 건강보험공단 {guOf(e)} 지사에서 할 수 있어요. 신청 창구를 안내해 주세요.</span>}
                      {resumeOpen?.id === n.elderId && (
                        <span className="nw-resume"><label htmlFor={`rs-${n.elderId}`}>퇴원 후 상황 <small>상세 화면에만 보여요 · 비우면 &ldquo;확인 필요&rdquo;</small></label>
                          <input id={`rs-${n.elderId}`} maxLength={60} value={resumeOpen.text} onChange={(ev) => setResumeOpen({ ...resumeOpen, text: ev.target.value })} placeholder="예: 고관절 수술 후 퇴원, 보행기 사용" />
                          <button className="ghost" onClick={() => setResumeOpen(null)}>취소</button>
                          <button className="btn sm pri" onClick={async () => { setDb(await api.resumeService(n.elderId, resumeOpen.text)); setResumeOpen(null); }}>재개</button></span>
                      )}
                    </div>
                  );
                }) : <div className="box muted">새로 들어온 소식이 없어요</div>}
              </div>
            </section>

            {/* 일정 요약 한 줄 → 사례 일정 페이지 */}
            <button className="week-line" onClick={() => setTab("cases")}><IconCalendar /><b>이번 주</b>{weekLine || "이번 주 일정 없음"}<span className="go">사례 일정 →</span></button>
          </div>

          {/* 2열: 어르신 상세 */}
          {selected ? detail(selected) : <div className="panel det muted">왼쪽에서 어르신을 골라 주세요</div>}
        </div>
      )}

      {/* 긴급 페이지 (혜림 12/14): 왼쪽 긴급 카드 + 오른쪽 어르신 상세 */}
      {tab === "em" && (() => {
        // 긴급 페이지 (혜림 12/14): 왼쪽 = 사진·이름·긴급 사유 목록 · 오른쪽 = 고른 긴급 카드 + 어르신 상세
        const list = db.emergencies;
        const cur = list.find((x) => x.id === emSel) ?? list.find((x) => x.elderId === sel && x.status !== "오분류")
          ?? list.find((x) => !x.status) ?? list.find((x) => x.status !== "오분류") ?? list[0];
        const curE = cur ? byId(cur.elderId) : selected;
        return (
        <div className="board em-page">
          <section aria-label="긴급 목록" id="em" className="panel em-sec em-side">
            <div className="em-head"><h2><IconWarn />긴급 {live > 0 && <span className="badge attn">{live}건</span>}</h2>
              <button className="reg-btn" onClick={() => setReg({ elderId: null, from: null })} title="전화로 먼저 보고받은 긴급을 직접 카드로 만들어요">+ 직접 등록</button></div>
            <details className="em-kinds"><summary>들어오는 즉시 떠요 · 종류 11가지</summary><p>{EMERGENCY_KINDS}</p></details>
            {list.length ? (
              <ul className="em-pick cscroll">{list.map((x) => (
                <li key={x.id}><button className={`${cur?.id === x.id ? "on" : ""} ${x.status === "오분류" ? "mis" : ""}`} aria-current={cur?.id === x.id ? "true" : undefined} onClick={() => { setEmSel(x.id); choose(x.elderId); }}>
                  <Image className="pf" src={avatarOf(x.elderId)} alt="" width={44} height={44} unoptimized />
                  <span className="ep-tx"><b>{nameOf(x.elderId)}</b><span className="ep-type">{x.status === "오분류" ? `오분류 · ${x.type}` : x.type}</span></span>
                  {!x.status && <i className="ep-dot" aria-label="처리 전" />}
                </button></li>
              ))}</ul>
            ) : <div className="em-empty">지금 올라온 긴급 알림이 없어요</div>}
          </section>
          <div className="em-right">
            {/* B 요구사항 "가장 중요" 문구 — 12/11 지웠다가 다시 넣음 (오해를 막는 칸) */}
            <p className="em-law"><IconWarn />시스템은 신고·보고를 대신하지 않습니다 · 신고와 보고는 사람이 직접 해요</p>
            {cur && <div className="em-list">{emCard(cur)}</div>}
            {curE ? detail(curE) : <div className="panel det muted">왼쪽에서 긴급 어르신을 골라 주세요</div>}
          </div>
        </div>
        );
      })()}

      {tab === "town" && (
        <TownMap elders={db.elders} emergencies={db.emergencies} today={active} dong={townRoom} onDong={setTownRoom} onChoose={chooseFromTown} />
      )}

      {tab === "cases" && (() => {
        const un = untested(db.elders);
        const cands = groupCandidates(db.elders).filter((g) => { const ck = db.alertChecks?.[`돌봄군 전환|${g.elderId}`]; return !ck || lt(ck.date, g.date); }); // 누르면 빠지고, 그 뒤 새로 나빠진 문항이 생기면 다시 나와요
        const shownCands = candQ.trim() ? cands.filter((g) => nameOf(g.elderId).includes(candQ.trim())) : cands;
        const chg = db.usualChanges ?? [];
        // 한 화면 (혜림 12/14): 왼쪽 = 돌봄군 전환 후보 이름 목록 · 오른쪽 = 달력. 이름·날짜를 누르면 작은 창이 떠요
        const todayIso = DEMO_TODAY.iso, ym = calMonth ?? todayIso.slice(0, 7);
        const [cy, cm] = ym.split("-").map(Number);
        const lead = (new Date(cy, cm - 1, 1).getDay() + 6) % 7, dim0 = new Date(cy, cm, 0).getDate();
        const cells = Array.from({ length: Math.ceil((lead + dim0) / 7) * 7 }, (_, i) => { const d = i - lead + 1; return d >= 1 && d <= dim0 ? `${ym}-${String(d).padStart(2, "0")}` : null; });
        const months = [...new Set([todayIso.slice(0, 7), ...cases.map((c) => c.iso.slice(0, 7))])].sort(), mi = months.indexOf(ym);
        const dayCases = (iso: string) => cases.filter((c) => c.iso === iso);
        const md = (iso: string) => `${Number(iso.slice(5, 7))}/${Number(iso.slice(8))}`;
        const W_POP = 360;
        // 작은 창 위치: 누른 것 바로 옆 (오른쪽에 자리가 없으면 왼쪽)
        const openPop = (kind: CasePop["kind"], key: string, el: HTMLElement) => {
          if (casePop?.kind === kind && casePop.key === key) { setCasePop(null); return; }
          const box = el.closest(".case-page") as HTMLElement, b = box.getBoundingClientRect(), r = el.getBoundingClientRect(), z = b.width / box.offsetWidth || 1;
          let x = (r.right - b.left) / z + 8;
          if (x + W_POP > box.offsetWidth) x = Math.max(8, (r.left - b.left) / z - W_POP - 8);
          const top = (r.top - b.top) / z, bottom = (r.bottom - b.top) / z, up = top > box.offsetHeight / 2;
          setCasePop({ kind, key, x, y: up ? Math.max(8, box.offsetHeight - bottom) : Math.max(8, top), up });
        };
        const g = casePop?.kind === "gc" ? cands.find((x) => x.elderId === casePop.key) : undefined;
        const caseRow = (c: (typeof cases)[number]) => {
          const ck = checkedOf(c);
          return (
            <div key={c.kind + c.elderId} className={`cp-case ${c.overdue ? "late" : ck ? "checked" : ""}`}>
              <div className="cp-line"><b>{c.kind}</b><button className="link" onClick={() => choose(c.elderId)}>{nameOf(c.elderId)}</button>
                {c.overdue ? <span className="badge attn">기한 지남</span> : -daysSince(c.date) === 0 ? <span className="badge brand">오늘</span> : <span className="muted">D-{-daysSince(c.date)}</span>}</div>
              <span className="muted">{c.todo}{c.note && <small className="cnote">{c.note}</small>}</span>
              <div className="cp-acts">{c.draft && <button className="ghost" onClick={() => { choose(c.elderId); setDtab("draft"); }}>재사정 초안 보기</button>}
                {ck ? <span className="ck-done">확인함 {ck.date}{!c.overdue && <button className="link" onClick={async () => setDb(await api.checkAlert(c.elderId, c.kind, null))}>되돌리기</button>}</span>
                  : <button className="ghost" onClick={async () => setDb(await api.checkAlert(c.elderId, c.kind, "확인"))}>확인함</button>}</div>
            </div>
          );
        };
        return (
        <div className="panel board-one case-page">
          {/* 왼쪽: 돌봄군 전환 후보 (일반 → 중점만 · 매주 월요일 계산 · 이름만 먼저) */}
          <aside className="case-side" aria-label="돌봄군 전환 후보">
            <div className="cs-h"><h4>돌봄군 전환 후보</h4><span className="badge brand">{cands.length}명</span></div>
            <small className="muted">일반 → 중점 · 매주 월요일 계산 · 이름을 누르면 내용이 보여요{DEMO && " · 예시 모드는 기록 글에서 찾은 예시"}</small>
            <input className="cs-find" value={candQ} onChange={(ev) => setCandQ(ev.target.value)} placeholder="이름 찾기" aria-label="전환 후보 이름 찾기" />
            <ul className="cs-people">
              {shownCands.length ? shownCands.map((x) => (
                <li key={x.elderId}><button className={casePop?.kind === "gc" && casePop.key === x.elderId ? "on" : ""} onClick={(ev) => openPop("gc", x.elderId, ev.currentTarget)}>
                  <Image className="pf" src={avatarOf(x.elderId)} alt="" width={32} height={32} unoptimized /><b>{nameOf(x.elderId)}</b><span aria-hidden="true">›</span></button></li>
              )) : <li className="muted cs-none">{cands.length ? "찾는 이름이 없어요" : "이번 주 전환 후보가 없어요"}</li>}
            </ul>
            <small className="muted">돌봄군을 바꾸는 버튼은 없어요</small>
            {/* 아래: 하반기 검사 안 한 분 · 이번 주 평소 정보가 바뀐 분 (0명이면 숨김) */}
            <div className="cs-foot">
              <button className="link" onClick={(ev) => openPop("un", "un", ev.currentTarget)}>하반기 검사 안 한 분<br /><small>우울 {un.우울.length} · 기억력 {un.기억력.length} · 낙상 {un.낙상.length}</small></button>
              {chg.length > 0 && <button className="link" onClick={(ev) => openPop("chg", "chg", ev.currentTarget)}>이번 주 평소 정보가 바뀐 분 {chg.length}명</button>}
            </div>
          </aside>

          {/* 오른쪽: 달력 */}
          <section className="case-main" aria-label="사례 일정 달력">
            <div className="cal-h">
              <h3>사례 일정</h3>
              <button className="ghost" disabled={mi <= 0} onClick={() => { setCalMonth(months[mi - 1]); setCasePop(null); }} aria-label="지난달">◀</button>
              <b>{cy}년 {cm}월</b>
              <button className="ghost" disabled={mi >= months.length - 1} onClick={() => { setCalMonth(months[mi + 1]); setCasePop(null); }} aria-label="다음 달">▶</button>
              <span className="cal-lg"><i className="late" />기한 지남<i className="soon" />다가오는 일정<i className="done" />확인함</span>
            </div>
            <small className="muted cal-note">알림 때: 재사정 30일 전 · 중지 만료 7일 전 · 기한이 지나면 처리할 때까지 (기관 설정값, 가정) · 날짜는 더미데이터에서 계산 · 날짜를 누르면 그 날 일정이 보여요</small>
            <div className="cal-g" role="grid" aria-label={`${cy}년 ${cm}월 사례 일정`} style={{ gridTemplateRows: `auto repeat(${cells.length / 7}, minmax(0, 1fr))` }}>
              {["월", "화", "수", "목", "금", "토", "일"].map((d) => <div key={d} className="cal-wd">{d}</div>)}
              {cells.map((iso, i) => {
                if (!iso) return <div key={`x${i}`} className="cal-c empty" />;
                const list = dayCases(iso), wk = i % 7;
                return (
                  <button key={iso} className={`cal-c ${iso === todayIso ? "today" : ""} ${casePop?.kind === "day" && casePop.key === iso ? "on" : ""} ${wk >= 5 ? "wkend" : ""}`} disabled={!list.length}
                    onClick={(ev) => openPop("day", iso, ev.currentTarget)} aria-label={`${md(iso)} 일정 ${list.length}건`}>
                    <span className="cal-d">{Number(iso.slice(8))}{iso === todayIso && <small>오늘</small>}</span>
                    {list.slice(0, 3).map((c) => <span key={c.kind + c.elderId} className={`cal-ev ${c.overdue ? "late" : checkedOf(c) ? "done" : "soon"}`}>{nameOf(c.elderId)} · {c.kind.replace(" 도래", "")}</span>)}
                    {list.length > 3 && <span className="cal-more">+{list.length - 3}건 더</span>}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 작은 창 (바깥을 누르거나 Esc면 닫혀요) */}
          {casePop && <div className="cp-back" onClick={() => setCasePop(null)} />}
          {casePop && (
            <div className="case-pop" role="dialog" aria-label="자세히" style={casePop.up ? { left: casePop.x, bottom: casePop.y, width: W_POP } : { left: casePop.x, top: casePop.y, width: W_POP }}>
              <button className="cp-x" onClick={() => setCasePop(null)} aria-label="닫기">✕</button>
              {casePop.kind === "gc" && g && <>
                <div className="cp-who"><Image className="pf" src={avatarOf(g.elderId)} alt="" width={40} height={40} unoptimized /><div><b>{nameOf(g.elderId)}</b><span className="muted">{g.item} 나빠짐</span></div></div>
                <p className="cp-text">{g.date} &ldquo;{g.phrase}&rdquo; · 재사정을 검토해 보세요</p>
                <div className="cp-acts">
                  <button className="ghost" onClick={async () => { setDb(await api.checkAlert(g.elderId, "돌봄군 전환", "확인")); setCasePop(null); }}>확인함</button>
                  <button className="ghost" onClick={async () => { setDb(await api.checkAlert(g.elderId, "돌봄군 전환", "무시")); setCasePop(null); }}>해당 없음</button>
                  <button className="link" onClick={() => choose(g.elderId)}>어르신 상세 보기 →</button>
                </div>
              </>}
              {casePop.kind === "day" && <>
                <b className="cp-title">{md(casePop.key)} 일정 {dayCases(casePop.key).length}건</b>
                <div className="cp-scroll">{dayCases(casePop.key).map(caseRow)}</div>
              </>}
              {casePop.kind === "un" && <>
                <b className="cp-title">하반기 검사 안 한 분</b>
                <div className="cp-scroll untested">{(["우울", "기억력", "낙상"] as const).map((k) => (
                  <div key={k}><b>{k} ({un[k].length}명)</b><div className="chips">{un[k].map((id) => <button key={id} className="chip sm" onClick={() => choose(id)}>{nameOf(id)}</button>)}</div></div>
                ))}</div>
              </>}
              {casePop.kind === "chg" && <>
                <b className="cp-title">이번 주 평소 정보가 바뀐 분</b>
                <ul className="cp-scroll untested">{chg.map((x, i) => <li key={i}><button className="link" onClick={() => choose(x.elderId)}>{nameOf(x.elderId)}</button> · {x.before} → {x.after} · {x.date}</li>)}</ul>
              </>}
            </div>
          )}
        </div>
        );
      })()}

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
                <button className="btn sm pri" onClick={() => { setAlertEm(null); setEmSel(x.id); choose(x.elderId); setTab("em"); }}>지금 확인하기</button></div>
            </div>
          </div>
        );
      })()}

      {reg && (
        <EmergencyRegister elders={db.elders} elderId={reg.elderId} from={reg.from} onClose={() => setReg(null)}
          onSave={async (input) => { setDb(await api.registerEmergency(input)); setReg(null); setEmSel(null); choose(input.elderId); setTab("em"); }} />
      )}

      {modalEm && (
        <Form13Drawer em={modalEm} onClose={() => setModal(null)}
          onSave={async (form, checked) => { setDb(await api.saveForm13(modalEm.id, form, checked)); if (checked) setModal(null); }} />
      )}
    </>
  );
}
