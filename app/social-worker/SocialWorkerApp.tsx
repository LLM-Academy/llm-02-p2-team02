"use client";
// 전담복지사 화면 (PC). 시연 데모 v4를 옮겼어요. 기준: 정채은(B) 요구사항 버전 1 (12/11)
// 배치 (12/14 채은 의견, 로컬 사본): 맨 위 AI 브리핑 한 줄 / 긴급 칸 / 왼쪽 오늘의 목록 8명 / 오른쪽 고른 어르신 / 맨 아래 소식·일정 한 줄
// A 긴급 칸 / B 오늘의 목록 / C 중지·사후관리 소식 / 일정 요약 한 줄 / D 어르신 상세 / F 연계 추천 / G 사례 일정 / 제13호 초안 (E 주간 요약은 뺌 · 12/14)
import { Fragment, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { VisitQuestion } from "@/lib/types";
import Image from "next/image";
import Link from "next/link";
import "../screens.css";
import AllElders, { type AllView } from "./AllElders";
import * as api from "@/lib/api";
import { SERVICE, SERVICE_TIP } from "@/lib/brand";
import {
  type Case, CASES, CASE_PLAN, DEMO_TODAY, ELDER_PROTECT, EMERGENCY_KINDS, FEEDBACK_WHY, MENTAL_CENTER, NEXT_ACTIONS, ORGS, STORAGE_KEY, SURVEY_Q, TOP_N, TOPICS, WELFARE,
  addDays, applyLive, avatarOf, causesOf, daysSince, draftRows, groupCandidates, guOf, untested, worseWeeks, isNewcomer, lt, hasTags, itemMarks, memos, nameOf, sundayOf, svcOf,
} from "@/lib/mock";
import type { Cause } from "@/lib/mock";
import { worseSpan } from "@/lib/server/score";
import { mockTryMemo } from "@/lib/mock";
import { AccountBox } from "@/components/Logout";
import type { AgentLog, Dashboard, Elder, Emergency, EmergencyStatus, FeedbackKind, LinkRec, TodayItem } from "@/lib/types";
import { DEMO_ANSWERS, F7, INST, WIDE, planFor, usualPlace, type Inst, type LinkKind } from "@/lib/links";
import {
  IconCalendar, IconCheck, IconGrid, IconHome, IconInbox, IconLink, IconPeople, IconReport, IconReset, IconSend, IconWarn, IconWhy,
} from "@/components/icons";
import Form13Drawer from "./Form13Drawer";
import EmergencyRegister from "./EmergencyRegister";
import PauseBoard from "./PauseBoard";
import { md, toWorkday } from "@/lib/workdays";
import CaseBoard, { CASE_KINDS, DraftModal, type CasePick } from "./CaseBoard";
import CaseRecord, { TaggedNotes } from "./CaseRecord";
import TryToday from "./TryToday";
import ServiceLogDesk from "./ServiceLogDesk";
import LinkBoard, { linkRows } from "./LinkBoard";
import LinkPrograms from "./LinkPrograms";
import { emergencySteps } from "@/lib/emergencyMemo";
import { countTypes, sortEmergencies } from "@/lib/emergencyOrder";
import { LONG, longRunners } from "@/lib/longRunners";
import { WorseBars } from "./MealCharts";

type Tab = "today" | "em" | "req" | "news" | "town" | "cases" | "weekly" | "logs" | "links";
// 상세에서 펼친 칸: none = 다 접힘 · ask 확인 요청 · next 상담 준비 · link 연계 추천 · more 확인함·점수·긴급으로 올리기 · rec 지난 기록 · fam 가족·일정 · draft 재사정 초안
type Rec = { id: string; kind: string | null; tab: Tab };
const TRY_ID = "E-232"; // 류정식 어르신 · 새 화면 방식을 이 한 분에게만 먼저 (채은 12/15)

const STATUSES: EmergencyStatus[] = ["입원·사고 처리함", "종결", "서비스 중지", "계속+관찰 강화", "오분류"]; // B 요구사항 A (12/11, 5개)
// 메모에서 "무슨 일"에 해당하는 문장 최대 2개 (원문 그대로). 못 찾으면 앞 문장 2개
const emLead = (x: Emergency) => { const said = x.registrar ? x.text.replace(/^전화 보고 \([\d:]+\)( · )?/, "") : x.text; if (!said) return "들은 내용을 적지 않았어요"; const t = said.split(/(?<=[.?!])\s+/), hit = t.filter((s) => /못 일어|주저앉|누워|넘어|쓰러|어지러|숨이|의식|다치|부어|피가|때리|큰소리|죽고|연락이? 안|안 받/.test(s)).filter((s) => !/방문함|신고함/.test(s)); return (hit.length ? hit : t).slice(0, 2).join(" "); };
const SUICIDE = ["자살 관련 표현", "자살 시도"];
// 피드백 버튼 화면 이름 (DB 값은 확인·수정·무시 그대로 · "무시"는 화면에 안 써요, B 요구사항 버전 2 B)
const FB_LABEL: Record<FeedbackKind, string> = { 확인: "확인함", 수정: "순서 바꿈", 무시: "이번 주 제외" };
const NC_WHO = ["보호자", "이웃", "경로당", "관리사무소", "기타"];
const REJECT_WHY = ["어르신이 원하지 않으심", "이미 받고 계심", "기록과 맞지 않음", "기타"];
// 비서 이름 (쉬운 말 + 원래 이름)
const WHO: Record<AgentLog["who"], [string, string]> = { "01": ["비서 1 · 기록 정리", "Agent 01"], "02": ["비서 2 · 우선순위", "Agent 02"], "03": ["비서 3 · 연계", "Agent 03"], 사람: ["전담복지사", "사람"] };
const REREAD_MS = 60_000; // 설정값: 창으로 돌아왔을 때 다시 읽는 가장 짧은 간격 (1분). 새 기록·순위를 빨리 보이게 하면서 DB 읽기 한도를 아껴요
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
// 채은 12/14: 한 화면에 너무 많이 모여 있어서 긴급·확인 요청·중지·사후관리를 따로 나눴어요 (옆 숫자 = 할 일)
const NAV = [["today", "오늘의 목록", IconGrid], ["em", "긴급 상황", IconWarn], ["req", "확인 요청", IconSend], ["links", "연계 진행 중", IconLink], ["news", "중지·사후관리", IconInbox], ["cases", "사례 일정", IconCalendar], ["town", "전체 어르신", IconPeople], ["logs", "업무일지", IconReport]] as const;
const NAV_GROUP: Partial<Record<Tab, string>> = { req: "돌봄 관리", town: "어르신 기록" }; // 이 메뉴 바로 위에 묶음 제목이 붙어요
const ymd = (d: string) => (/^\d{4}-\d{2}-\d{2}/.test(d) ? `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}` : d); // "2026-12-09" → "12/9"
// 순위가 올라온 분을 열어 봤는지. 이 브라우저에만 남아요. 값은 올라온 시각이라서, 나중에 또 오르면 다시 빛나요
// 아우리 그림. 왼쪽 메뉴 · [연계 추천] 버튼 · 연계 추천 칸에서 같이 써요
const Auri = ({ className }: { className: string }) => <picture className={className}><source srcSet="/ai-bot-still.webp" media="(prefers-reduced-motion: reduce)" /><img src="/ai-bot.webp" alt="" width={128} height={128} /></picture>;
const SEEN_KEY = "auri-seen-rise";
const DONE_KEY = "auri-todo-done"; // "아직 안 끝난 일"에서 체크한 것. 이 브라우저에만 남아요
const readDone = (): string[] => { try { const x = JSON.parse(localStorage.getItem(DONE_KEY) ?? "[]"); return Array.isArray(x) ? x : []; } catch { return []; } };
const readSeen = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(SEEN_KEY) ?? "{}") ?? {}; } catch { return {}; } };
const scrollTo = (id: string) => setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);

export default function SocialWorkerApp({ login = false }: { login?: boolean }) { // login: 로그인이 켜져 있으면 계정 칸·로그아웃을 보여요
  const [db, setDb] = useState<Dashboard | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [tab, setTab] = useState<Tab>("today");
  const [townRoom, setTownRoom] = useState<string | null>(null); // 전체 어르신: 고른 동네 (기록에서 돌아와도 그대로)
  const [allView, setAllView] = useState<AllView>({ map: false, only: null }); // 전체 어르신: 동네별 / 지도, 골라 보기
  const [back, setBack] = useState<Tab | null>(null); // 다른 메뉴에서 이름을 눌러 상세로 왔을 때 돌아갈 메뉴
  const [casePick, setCasePick] = useState<CasePick | null>(null); // 사례 일정: 달력에서 고른 것 (null = 가장 급한 주)
  const [calMonth, setCalMonth] = useState<string | null>(null); // 사례 일정 달력에서 보는 달 (null = 이번 달)
  const [caseDraft, setCaseDraft] = useState<string | null>(null); // 사례 일정: 그 자리에서 펼친 재사정 초안
  const [rec, setRec] = useState<Rec | null>(null); // 이름을 누르면 여는 어르신 기록. 누른 메뉴 위에 열리고, 돌아가면 그 메뉴가 그대로 있어요 (채은 12/14)
  const [backRec, setBackRec] = useState<Rec | null>(null); // 어르신 기록에서 [확인 요청] 등을 눌러 상세로 왔을 때 돌아갈 기록
  const [sel, setSel] = useState<string | null>(null);
  const [fbOpen, setFbOpen] = useState<{ id: string; kind: FeedbackKind; why: string; note: string } | null>(null);
  const [reqOpen, setReqOpen] = useState<string | null>(null);
  const [reqNotes, setReqNotes] = useState<Record<string, string>>({}); // 더 묻고 싶은 것: 어르신마다 따로 (앞 어르신에게 쓰던 글이 다음 분에게 남지 않게)
  const [reqError, setReqError] = useState("");
  const [acts, setActs] = useState<Record<string, boolean>>({});
  // [상담 준비] 질문 (저장하지 않아요 · 채은 12/14)
  const [prep, setPrep] = useState<{ id: string; st: "load" | "ok" | "fail"; qs: VisitQuestion[] } | null>(null);
  const [modal, setModal] = useState<string | null>(null);
  // 채은 12/15: 오늘의 목록 접기 · 이름 줄 ⋯ 메뉴 · 비서 3 연계 추천 창
  const [listOpen, setListOpen] = useState(true); // 처음에는 목록 + 상세. [확대]를 누르면 목록을 접고 상세를 넓게 (혜림 12/16)
  const [revisit, setRevisit] = useState<string | null>(null); // 류정식 시험: [검토 완료] → 다시 볼 날 고르기
  const [doneTodos, setDoneTodos] = useState<string[]>(readDone);
  const [askOpen, setAskOpen] = useState<string | null>(null), [sending, setSending] = useState(false); // 오른쪽에서 펼쳐지는 확인 요청 창 · 아우리 로딩 화면 (혜림 12/16)
  const [seenRise, setSeenRise] = useState<Record<string, string>>(readSeen); // 순위가 올라온 분 중 열어 본 분 (혜림 12/16)
  const [menuOf, setMenuOf] = useState<string | null>(null);
  const [recFocus, setRecFocus] = useState<string | null>(null); // 류정식 시험: [주별 근거 보기] → 기록 탭을 그 항목 칩이 켜진 채로
  // 채은 12/15: ⋯ 메뉴·다시 볼 날 창은 바깥 빈 곳을 누르거나 Esc를 누르면 닫혀요
  useEffect(() => {
    if (!menuOf && !revisit) return;
    const shut = (ev: Event) => { if (ev instanceof KeyboardEvent ? ev.key === "Escape" : !(ev.target as Element).closest?.(".hmore, .hmenu, .rv, .hok")) { setMenuOf(null); setRevisit(null); } };
    document.addEventListener("mousedown", shut); document.addEventListener("keydown", shut);
    return () => { document.removeEventListener("mousedown", shut); document.removeEventListener("keydown", shut); };
  }, [menuOf, revisit]);
  const [linkOf, setLinkOf] = useState<string | null>(null);
  const [sideTab, setSideTab] = useState<"ask" | "next" | "link">("link");
  const [midTab, setMidTab] = useState<"why" | "rec">("why"); // 류정식 시험: 가운데 칸 [오늘 이유 | 기록]
  // 2단계: 비서가 일하는 장면
  const [notices, setNotices] = useState<AgentLog[]>([]);
  const [highlights, setHighlights] = useState<AgentLog[]>([]);
  const [newLinks, setNewLinks] = useState<string[]>([]);
  const [editEm, setEditEm] = useState<string | null>(null); // 처리 바꾸기를 연 긴급 (새로 고르기 전까지 먼저 정한 결과는 그대로)
  const [alertEm, setAlertEm] = useState<string | null>(null); // 크게 알리는 긴급
  const [alarm, setAlarm] = useState(false); // 화면 테두리 빨갛게
  // 3단계: [긴급 직접 등록] 창 (elderId가 있으면 상세의 [긴급으로 올리기]에서 연 것)
  const [reg, setReg] = useState<{ elderId: string | null; from: string | null } | null>(null);
  // 버전 2 (12/15)
  const [more, setMore] = useState(false); // 오늘의 목록 9위 아래 보기
  const [ncOpen, setNcOpen] = useState<string | null>(null); // [간접 확인됨] 누구에게
  const [resumeOpen, setResumeOpen] = useState<{ id: string; text: string } | null>(null); // 입원 재개: 퇴원 후 상황
  const [reqTopic, setReqTopic] = useState("식사량");
  const findRef = useRef<HTMLInputElement>(null);
  const [find, setFind] = useState(""); // 어르신 찾기 (12/14 · 목록에 없는 어르신 상세로 가는 길)
  const [ltc, setLtc] = useState<Record<string, boolean>>({}); // [장기요양 추천 보기]
  const [made, setMade] = useState<Record<string, "wait" | "done">>({}); // 9위 아래: 누를 때 추천 만들기
  const [adopt, setAdopt] = useState<{ id: string; kind: LinkKind; org: string } | null>(null);
  const [reject, setReject] = useState<{ id: string; kind: LinkKind; why: string; etc: string } | null>(null);
  const [saveFail, setSaveFail] = useState<"" | "fail" | "stale">(""); // 저장 실패 안내 (화면 위에 늘 보여요)
  const readAt = useRef(0); // 마지막으로 대시보드를 읽은 때
  const seenRef = useRef<Set<string> | null>(null);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => { if (linkOf) document.querySelectorAll(".dash .dscroll").forEach((x) => x.scrollTo(0, 0)); }, [linkOf, sideTab]); // 연계 추천 페이지는 맨 위부터
  // 새 활동 줄이 들어오면 하나씩 보여 주고, 생활지원사 메모로 들어온 긴급이면 마지막에 크게 알려요
  useEffect(() => {
    if (!db) return;
    const ids = db.log.map((x) => x.id);
    if (!seenRef.current) { seenRef.current = new Set(ids); return; }
    const seen = seenRef.current, fresh = db.log.filter((x) => !seen.has(x.id));
    if (!fresh.length) return;
    fresh.forEach((x) => seen.add(x.id));
    fresh.forEach((entry, i) => later(() => {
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

  const load = () => api.getDashboard().then((d) => { if (!api.USE_MOCK) applyLive(d.elders); setDb(d); setLoadError(false); setSel((s) => s ?? d.today[0]?.elderId ?? d.elders[0]?.id ?? null); }).catch(() => { readAt.current = 0; setLoadError(true); });
  /** 저장 한 번. 성공하면 새 화면 내용을 넣고 true, 실패하면 안내를 띄우고 false (쓰던 글과 열린 칸은 부른 쪽이 그대로 둬요) */
  const run = async (job: () => Promise<Dashboard>, notice = true): Promise<boolean> => {
    setSaveFail("");
    try { setDb(await job()); return true; }
    catch (err) {
      if (err instanceof api.SavedButStale) { setSaveFail("stale"); return true; }
      if (notice) setSaveFail("fail");
      return false;
    }
  };
  // 읽거나 저장해서 새 내용이 들어올 때마다 시각을 적어 둬요
  useEffect(() => { if (db) readAt.current = Date.now(); }, [db]);
  // 16:9 한 화면: 1600×900에 맞춰 짠 화면을 창 크기에 맞게 통째로 키우거나 줄여요
  useEffect(() => {
    const fit = () => document.documentElement.style.setProperty("--fit", String(Math.min(1.6, Math.max(0.6, Math.min(innerWidth / 1600, innerHeight / 900)))));
    fit(); window.addEventListener("resize", fit);
    return () => { window.removeEventListener("resize", fit); document.documentElement.style.removeProperty("--fit"); };
  }, []);
  // Ctrl+K(맥은 ⌘K): 어르신 찾기 칸으로 바로 가요
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => { if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && !ev.shiftKey && ev.key.toLowerCase() === "k" && findRef.current) { ev.preventDefault(); findRef.current.focus(); findRef.current.select(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    readAt.current = Date.now(); load();
    // 같은 브라우저의 생활지원사 화면에서 저장하면 바로 다시 읽어요 (시연용)
    const onStorage = (ev: StorageEvent) => { if (ev.key === STORAGE_KEY) load(); };
    // 창으로 돌아올 때: 마지막으로 읽은 뒤 REREAD_MS(1분)가 지났을 때만 다시 읽어요 (DB 읽기 한도 · 12/16). 저장·처리한 뒤에는 바로 새로 읽어요
    const onFocus = () => { if (Date.now() - readAt.current < REREAD_MS) return; readAt.current = Date.now(); load(); };
    window.addEventListener("storage", onStorage); window.addEventListener("focus", onFocus);
    return () => { window.removeEventListener("storage", onStorage); window.removeEventListener("focus", onFocus); };
  }, []);

  const resetDemo = async () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    seenRef.current = null;
    setNotices([]); setHighlights([]); setNewLinks([]); setAlarm(false); setSeenRise({}); setDoneTodos([]); setAskOpen(null); try { localStorage.removeItem(SEEN_KEY); localStorage.removeItem(DONE_KEY); } catch { /* 없어도 괜찮아요 */ }
    setAlertEm(null); const fresh = await api.resetDemo(); setDb(fresh); setSel(fresh.today[0]?.elderId ?? null); setFbOpen(null); setActs({}); setMade({}); setLtc({}); setMore(false); setAdopt(null); setReject(null); setNcOpen(null); setResumeOpen(null); setRec(null); setBackRec(null); setTab("today"); setReqNotes({}); setSaveFail("");
  };
  // 시연 장면: 생활지원사가 긴급 메모를 저장한 것처럼
  const DEMO = api.USE_MOCK; // 실제 DB 연결이면 시연용 버튼을 숨겨요 (누르면 예시 데이터로 바뀌어서 · 재훈 12/14 요청)
  // 사례 일정은 아직 더미데이터에서 계산한 것 (재훈 DB에 칸이 생기면 바꿔요) → 실제 연결이면 DB에 있는 어르신 것만
  const live = (list: Case[]) => (db && !DEMO ? list.filter((c) => db.elders.some((x) => x.id === c.elderId)) : list)
    // 사후관리 중인 분은 재사정·모니터링 알림에서 빼요 (채은 12/14)
    .filter((c) => c.far === "past" || !(/재사정|모니터링/.test(c.kind) && db?.elders.find((x) => x.id === c.elderId)?.svc === "사후관리"))
    .map((c) => (c.far === "past" ? c : toWorkday(c, DEMO_TODAY.iso))); // 쉬는 날이 기한이면 그 전 평일로
  const cases = live(CASES), plan = live(CASE_PLAN);
  // [확인함] 누른 알림: 기한 전이면 흐리게 남기고 메인 일정 한 줄 숫자에서 빼요. 기한이 지나면 다시 진하게 "기한 지남"
  const checkedOf = (c: { kind: string; elderId: string }) => db?.alertChecks?.[`${c.kind}|${c.elderId}`];
  const simulate = async () => { setTab("today"); setRec(null); await run(() => api.simulateUrgent()); };

  // 메뉴 옆 숫자: 처리할 긴급 / 답 기다리는 확인 요청 / 할 일 있는 소식 / 이번 주 + 기한 지난 일정 (0이면 안 보여요)
  const sunday = sundayOf(DEMO_TODAY.md), monday = addDays(sunday, -6);
  const navCount: Partial<Record<Tab, number>> = db ? {
    em: db.emergencies.filter((x) => !x.status).length, req: Object.keys(db.requests).length, links: linkRows(db.elders).length, news: db.news.filter((n) => n.kind === "할 일 있음").length,
    cases: cases.filter((c) => c.overdue || (!checkedOf(c) && !lt(c.date, monday) && !lt(sunday, c.date))).length,
  } : {};

  /* ---------- 대시보드 틀: 왼쪽 메뉴 + 오른쪽 내용 ---------- */
  const shell = (content: ReactNode, top?: ReactNode) => (
    <div className={`dash ${alarm ? "alarm" : ""}`}>
      <aside className="side">
        <Link href="/" className="side-brand" aria-label="처음 화면으로">
          <Image className="mark" src={SERVICE.icon} alt="" width={48} height={48} unoptimized />
          <span className="side-nm"><span className="svc-name" title={SERVICE_TIP}>{SERVICE.name}</span><span className="side-role">전담복지사</span></span>
        </Link>
        <nav className="side-nav" aria-label="전담복지사 메뉴">
          {NAV.map(([k, n, Ic]) => (
            <Fragment key={k}>
            {NAV_GROUP[k] && <span className="side-lab">{NAV_GROUP[k]}</span>}
            <button data-menu={k} className={tab === k ? "on" : ""} aria-current={tab === k ? "page" : undefined} onClick={() => { setTab(k); setBack(null); setCasePick(null); setCaseDraft(null); setRec(null); setBackRec(null); setLinkOf(null); }}><Ic />{n}{navCount[k] ? <span className={`nav-n ${k === "em" ? "hot" : ""}`}>{navCount[k]}</span> : tab === k ? <svg className="nav-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg> : null}</button>
            </Fragment>
          ))}
        </nav>
        {/* 로그인이 켜져 있으면 둘 다 이 화면으로 되돌아와서 숨겨요 */}
        {!login && <><hr />
        <nav className="side-nav" aria-label="다른 화면">
          <Link href="/"><IconHome />처음 화면</Link>
        </nav></>}
        <div className="side-foot">
          {/* AI봇 캐릭터 (혜림 12/15): 꾸밈이에요. 움직임 줄이기를 켠 컴퓨터에서는 멈춘 그림이 나와요 */}
          <Auri className="side-bot" />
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
          {login && <AccountBox id="S-01" label="전담복지사" />}
        </div>
      </aside>
      <main className="dmain">
        <header className="dtop">
          <h1 className="sr-only">전담복지사 · {NAV.find(([k]) => k === tab)?.[1]}</h1>
          <p className="dt-line"><span className="muted">{DEMO ? "가상 날짜" : "오늘"}</span> <b className="dt-date">{DEMO_TODAY.label}</b></p>
          {db && finder()}
          {top}
        </header>
        {content}
      </main>
    </div>
  );

  /* ---------- 어르신 찾기: 이름·번호·동으로 찾아 [전체 어르신]의 그분 기록으로 (혜림 12/16) ---------- */
  function finder() {
    if (!db) return null;
    const q = find.trim(), Q = q.toUpperCase();
    const hits = q ? db.elders.filter((e) => (e.name ?? "").includes(q) || e.id.includes(Q) || e.id.replace("E-", "").includes(q) || e.dong.includes(q)).slice(0, 8) : [];
    const stOf = (e: Elder) => {
      if (db.emergencies.some((z) => z.elderId === e.id && !z.status)) return <span className="badge attn">긴급</span>;
      if (db.today.some((x) => x.elderId === e.id) && !db.feedback[e.id]) return <span className="badge brand">오늘의 목록</span>;
      const sv = svcOf(e); return sv !== "서비스중" ? <span className="badge gray">{sv}</span> : null;
    };
    const go = (id: string) => { setTab("town"); setBack(null); setBackRec(null); setLinkOf(null); openRec(id, null, "town"); setFind(""); };
    return (
      <div className="finder" role="search">
        <svg className="find-ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>
        <input ref={findRef} value={find} onChange={(ev) => setFind(ev.target.value)} placeholder="어르신 이름, 번호, 동" title="이름, 번호(E-076), 동으로 찾아요" aria-label="어르신 찾기"
          onKeyDown={(ev) => { if (ev.key === "Enter" && hits[0]) go(hits[0].id); if (ev.key === "Escape") setFind(""); }} />
        <kbd aria-hidden="true">Ctrl K</kbd>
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
  const seeRise = (id: string) => {
    const up = db.today.find((x) => x.elderId === id)?.up; if (!up || seenRise[id] === up) return;
    const next = { ...seenRise, [id]: up }; setSeenRise(next);
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(next)); } catch { /* 저장이 막혀 있으면 이번 화면에서만 꺼져요 */ }
  };
  const choose = (id: string) => { seeRise(id); setSel(id); setReqOpen(null); setReqError(""); setTab("today"); setBack(tab === "today" ? null : tab); setBackRec(rec?.tab === tab ? rec : null); setRec(null); setFbOpen(null); setMenuOf(null); setMidTab("why"); setSideTab("link"); if (id === TRY_ID) setLinkOf(null); setLinkOf((l) => (l === id ? l : null)); if (innerWidth < 1101) scrollTo("activity-detail"); };
  const openRec = (id: string, kind: string | null = null, at: Tab = tab) => { seeRise(id); setCaseDraft(null); setReqError(""); setRec({ id, kind, tab: at }); };
  function openActivity(entry: AgentLog) {
    const id = entry.elderId;
    const target = activityTarget(entry);
    setNotices((items) => items.filter((x) => x.id !== entry.id));
    if (!id) return;
    choose(id);
    if (target === "link") {
      setLinkOf(id); setSideTab("link");
      setNewLinks((ids) => ids.filter((x) => x !== id));
    }
    if (target === "em") setTab("em");
    if (target === "news") setTab("news");
    if (target === "rank" && (shownRank[id] ?? 0) > TOP_N) setMore(true);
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
  const emSet = async (em: Emergency, status: EmergencyStatus | null) => {
    if (status === em.status) { setEditEm(null); return; }
    if (!await run(async () => {
      const d = await api.setEmergencyStatus(em.id, status);
      if (d.emergencies.find((z) => z.id === em.id)?.form13 && status && status !== "오분류") setModal(em.id);
      return d;
    })) return;
    setEditEm(null);
  };

  /* ---------- A. 긴급 칸 ---------- */
  // 채은 12/14 "누구보다 가시성이 중요": 긴 메모 대신 무슨 일(핵심 문장) · 한 일(✓) · 남은 기한이 먼저 보여요. 원문은 접어 둬요
  const emMemo = (x: Emergency) => <details className="emx-memo"><summary>{x.registrar ? "전화로 들은 내용 전체" : "메모 전체 보기"}</summary><p>{x.text}</p></details>;
  const emBadges = (x: Emergency) => <>
    {x.registrar && <span className="badge reg-b" title={`등록한 사람 ${x.registrar}`}>전담사 등록</span>}
    {x.direct && <span className="badge reg-b" title="생활지원사가 태그 확인 화면에서 긴급을 직접 골랐어요 (직접_표시)">생활지원사 직접 표시</span>}
    {x.isNew && <span className="badge attn">방금 들어옴</span>}
  </>;
  const emPick = (x: Emergency) => STATUSES.map((s) => <button key={s} aria-pressed={x.status === s} className={`emb ${s === "오분류" ? "alt" : ""} ${x.status === s ? "now" : ""}`} onClick={() => emSet(x, s)}>{x.status === s && "✓ "}{s}</button>);
  const emCard = (x: Emergency) => {
    const e = byId(x.elderId), day = x.at.split(" ")[0];
    return (
      <article key={x.id} id={`activity-em-${x.elderId}`} className="emx" aria-label={`긴급 ${x.type} ${nameOf(x.elderId)}`}>
        <div className="emx-who">
          <div className="emx-identity">
            <Image src={avatarOf(x.elderId)} alt="" width={84} height={84} unoptimized />
            <span className="em-type">{x.type}</span>
            <button className="em-who" onClick={() => openRec(x.elderId)}>{nameOf(x.elderId)}</button>
            <small>{x.at} · 생활지원사 {e.worker}</small>
          </div>
          {(x.scene?.atDay || x.registrar || x.direct || x.isNew) && (
            <div className="emx-meta">
              {x.scene?.atDay && <small className="emx-at">발생 {x.scene.atDay.split("-").slice(1).map(Number).join("/")} {x.scene.at}</small>}
              {emBadges(x)}
            </div>
          )}
        </div>
        <div className="emx-what">
          <p>{emLead(x)}</p>
          {!!x.evidence?.length && <div className="emx-ev"><b>함께 볼 기록</b><ul>{x.evidence.map((t) => <li key={t}>{t}</li>)}</ul></div>}
          {guide(x, e)}
          {emMemo(x)}
        </div>
        <div className="emx-due">{([["유선 보고", 1], ["서류 보고", 3]] as const).map(([k, n]) => {
          const left = -daysSince(addDays(day, n));
          return <div key={k} className={left < 0 ? "over" : left === 0 ? "today" : ""}><span>{k}</span><b>{left < 0 ? `${-left}일 지남` : left === 0 ? "오늘까지" : `${left}일 남음`}</b><small>기한 {addDays(day, n)}</small></div>;
        })}</div>
        <div className="emx-pick"><b>어떻게 처리했나요?</b>{emPick(x)}</div>
      </article>
    );
  };
  // 처리한 긴급: 한 건 = 한 줄
  const emDone = (x: Emergency) => (
    <div key={x.id} className={`emd ${editEm === x.id ? "open" : ""}`}>
      <div className="emd-r">
        <span className="emd-t">{x.type}</span>
        <button className="em-who" onClick={() => openRec(x.elderId)}>{nameOf(x.elderId)}</button>
        <span className="emd-q" title={x.text}>{emLead(x)}</span>
        <span className="emd-d">{x.at.split(" ")[0]}</span>
        <span className={`emd-s ${x.status === "오분류" ? "off" : ""}`}>✓ {x.status}</span>
        <span className="emd-a">{x.form13 && x.status !== "오분류" && <button className="link" title="제13호 초안 · 제출은 직접 해요" onClick={() => setModal(x.id)}>제13호 초안{x.checked ? " ✓" : ""}</button>}
          <button className="emd-b" aria-expanded={editEm === x.id} onClick={() => setEditEm(editEm === x.id ? null : x.id)}>{editEm === x.id ? "닫기" : "처리 바꾸기"}</button></span>
      </div>
      {editEm === x.id && (
        <div className="emd-e">
          <div className="emx-pick"><b>무엇으로 바꿀까요?</b>{emPick(x)}</div>
          <div className="emd-x"><button className="emd-keep" onClick={() => setEditEm(null)}>← 그대로 두고 돌아가기</button><button className="link" onClick={() => emSet(x, null)}>처리할 긴급으로 되돌리기</button></div>
          {emMemo(x)}
        </div>
      )}
    </div>
  );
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
            <button className="link" onClick={() => run(() => api.reportEmergency(x.id))}>{x.reportedAt ? "신고 기록 지우기" : "신고함"}</button>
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
    // 신고 순서대로, 생활지원사 메모에 적혀 있는 것만 ✓ (없으면 "메모에 없음" — 안 했다는 뜻은 아니에요)
    return <ul className="emx-steps" aria-label="신고 순서 · 메모에 적힌 것">{emergencySteps(x.text).map(({ name, state }) => <li key={name} className={state === "했음" ? "on" : state === "확인" ? "ask" : ""}><i>{state === "했음" ? "✓" : state === "확인" ? "!" : "?"}</i>{name}{state !== "했음" && <small>{state === "확인" ? x.registrar ? "적은 내용을 읽어 보세요" : "메모를 읽어 보세요" : x.registrar ? "적은 내용에 없음" : "메모에 없음"}</small>}</li>)}</ul>;
  };

  /* ---------- B. 오늘의 목록 (버전 2: 기록이 들어올 때마다 그 어르신만 다시 계산 · 첫 화면 8명 + [더 보기]) ---------- */
  // 한 줄 = 순위 · 이름 · 이유 한 줄 (채은 12/14 "정보가 너무 많아서" → 막대·날짜는 뺌). 근거·AI 한 줄·버튼 3개는 오른쪽 상세로 옮겼어요
  const shortReason = (t: string) => t.replace(/ \(.*$/, "");
  // "식사량 최근 4주 중 3주 나빠짐" → "식사량이 최근 4주 중 3주 나빠졌어요" (그 밖의 이유는 글 그대로)
  const sayReason = (t: string) => shortReason(t).replace(/^(\S+) (.*)나빠짐$/, (_, k: string, w: string) => `${k}${(k.charCodeAt(k.length - 1) - 0xac00) % 28 ? "이" : "가"} ${w}나빠졌어요`);
  // 새 기록 때문에 오른 분: 바로 전 순위 (활동 기록에 남은 것)
  const fromRank = (id: string) => db.log.findLast((l) => l.elderId === id && /\(\d+위 → \d+위\)/.test(l.text))?.text.match(/\((\d+)위 →/)?.[1];
  // 순위가 올라온 분: "10위 → 3위". 뒤 숫자는 지금 목록에 보이는 순위예요 (혜림 12/16)
  const roseTo = (x: TodayItem, no?: number) => {
    if (!x.up || x.back || !no || db.feedback[x.elderId]) return null;
    const from = fromRank(x.elderId);
    return !from ? "새로 올라옴" : +from > no ? `${from}위 → ${no}위` : null;
  };
  const markOf = (x: TodayItem, no?: number) => x.back ? <span className="delta new" title={`${x.back} 확인함`}>다시 들어옴</span>
    : roseTo(x, no) ? <span className="delta up" title={`${x.up}에 새 기록이 들어와서 순위가 올랐어요`}>{roseTo(x, no)}</span>
    : x.fresh ? <span className="delta new" title={x.fresh}>새로 들어옴</span> : null;
  const liRow = (x: TodayItem, no?: number) => {
    const f = db.feedback[x.elderId], e = byId(x.elderId);
    return (
      <div key={x.elderId} id={`activity-rank-${x.elderId}`} className={`lr ${sel === x.elderId ? "on" : ""} ${roseTo(x, no) && seenRise[x.elderId] !== x.up ? "rise" : ""} ${f && f.kind !== "수정" ? "dim" : ""}${highlightFor(x.elderId, "rank") || highlightFor(x.elderId, "link")}`}>
        <button className="lr-b" aria-pressed={sel === x.elderId} onClick={() => choose(x.elderId)}>
          <span className="rk">{no ?? "·"}</span><Image className="pf" src={avatarOf(x.elderId)} alt="" width={40} height={40} unoptimized />
          <span className="lr-t">
            <span className="lr-n"><b>{nameOf(x.elderId)}</b>{isNewcomer(e) && <span className="tag-new" title="새 대상자 · 평소 기록이 적어요">새</span>}{e.group === "중점" && <span className="tag-focus" title="중점돌봄군">중점</span>}{f ? <span className="badge gray">{FB_LABEL[f.kind]}</span> : markOf(x, no)}</span>
            <span className="lr-w" title={x.reason}>{shortReason(x.reason)}</span>
          </span>
        </button>
      </div>
    );
  };
  /** 오늘의 목록 버튼 3개 (고른 어르신 상세에서 눌러요) */
  const feedback = (x: TodayItem) => {
    const f = db.feedback[x.elderId];
    if (f && x.elderId === TRY_ID && f.kind === "확인") return (
      <div className="rv-done"><span className="badge ok">✓ 검토 완료 {f.date}</span><span className="rv-when">{f.until ? <><b>{f.until}</b>에 다시 올라와요</> : <>다음 기록이 들어오면 다시 올라와요</>} · 더 나빠지면 바로</span>
        <button className="link" onClick={() => run(() => api.sendFeedback(x.elderId, null))}>되돌리기</button>
        {DEMO && <span className="rv-demo"><small>시연 · 새 메모가 들어온 것처럼:</small><button className="chip sm" onClick={() => setDb(mockTryMemo(x.elderId, "same"))}>같은 내용</button><button className="chip sm" onClick={() => setDb(mockTryMemo(x.elderId, "worse"))}>더 나빠짐</button></span>}</div>
    );
    if (f) return (
      <div className="dfb"><span className={`badge ${f.kind === "확인" ? "ok" : f.kind === "무시" ? "gray" : "brand"}`}>{f.date} {f.at ?? ""} {FB_LABEL[f.kind]}{f.until ? ` (~${f.until})` : ""}{f.rank ? ` · 그때 ${f.rank}위` : ""}{f.why ? ` · ${f.why}` : ""}{f.note ? ` · ${f.note}` : ""}</span>
        <button className="link" onClick={() => run(() => api.sendFeedback(x.elderId, null))}>되돌리기</button></div>
    );
    if (fbOpen?.id === x.elderId) return (
      <div className="fbbox"><div className="lab">{FB_LABEL[fbOpen.kind]} 이유 · 고르고, 필요하면 짧게 적어요</div>
        <div className="chips">{FEEDBACK_WHY.map((w) => <button key={w} className={`chip sm ${fbOpen.why === w ? "on" : ""}`} onClick={() => setFbOpen({ ...fbOpen, why: fbOpen.why === w ? "" : w })}>{w}</button>)}</div>
        <input maxLength={60} placeholder="짧게 더 적기 (선택)" value={fbOpen.note} onChange={(ev) => setFbOpen({ ...fbOpen, note: ev.target.value })} aria-label="피드백 메모" />
        <div className="fbacts"><button className="ghost" onClick={() => setFbOpen(null)}>취소</button>
          <button className="btn sm pri" onClick={async () => { if (await run(() => api.sendFeedback(fbOpen.id, { kind: fbOpen.kind, date: DEMO_TODAY.md, why: fbOpen.why, note: fbOpen.note.trim() }))) setFbOpen(null); }}>{FB_LABEL[fbOpen.kind]} 저장</button></div></div>
    );
    return (
      <div className="dfb">
        <button className="ok" onClick={() => run(() => api.sendFeedback(x.elderId, { kind: "확인", date: DEMO_TODAY.md }))} title="목록에서 빠져요. 새 신호 기록이 들어오면 다시 들어와요">확인함</button>
        <button onClick={() => setFbOpen({ id: x.elderId, kind: "수정", why: "", note: "" })} title="기록만 남아요. 순서는 다음 계산 때 점수대로 돌아가요">순서 바꿈</button>
        <button onClick={() => setFbOpen({ id: x.elderId, kind: "무시", why: "", note: "" })} title={`이번 주 일요일(${sundayOf(DEMO_TODAY.md)})까지 목록에서 빠져요. 긴급은 그대로 맨 위에 떠요`}>이번 주 제외</button>
      </div>
    );
  };
  // 서비스중인 분만 (처리 중(입원)·중지·사후관리는 소식 칸으로). [확인함]·[이번 주 제외]를 누른 분은 빠져요 ([순서 바꿈]은 그대로)
  const inList = db.today.filter((x) => svcOf(byId(x.elderId)) === "서비스중");
  const out = (id: string) => { const f = db.feedback[id]; return Boolean(f && (f.kind === "확인" || (f.kind === "무시" && !lt(f.until ?? DEMO_TODAY.md, DEMO_TODAY.md)))); };
  const active = inList.filter((x) => !out(x.elderId));
  const done = inList.filter((x) => out(x.elderId));
  const shownRank: Record<string, number> = Object.fromEntries(active.map((x, i) => [x.elderId, i + 1]));
  // "오래 이어진 분" 줄: 첫 화면 8명 밖이면서 한 항목이 4주 연속 나빠진 분 (채은 2단계 2-12). worseStreaks는 서버가 준 값, 예시 모드는 같은 계산(mock.ts)
  const longs = longRunners(active.map((x) => x.elderId), TOP_N, (id) => { const e = byId(id); return e.worseStreaks ?? Object.entries(worseWeeks(e)).map(([항목, v]) => ({ 항목, 주: v.n })); });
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
          <div className="chips">{NC_WHO.map((w) => <button key={w} className="chip sm" onClick={async () => { if (await run(() => api.settleNoContact(n.elderId, "간접 확인됨", w))) setNcOpen(null); }}>{w}</button>)}</div>
          <div className="fbacts"><button className="ghost" onClick={() => setNcOpen(null)}>취소</button></div></div>
      ) : (
        <div className="fb"><button onClick={() => setNcOpen(n.elderId)}>간접 확인됨</button>
          <button className="nc-up" onClick={() => run(() => api.settleNoContact(n.elderId, "연락 두절"))}>그래도 안 됨 → 긴급 &ldquo;연락 두절&rdquo;</button></div>
      )}
    </div>
  );
  // C. 중지·사후관리 소식 (순위 없음): [할 일 있음] 먼저, 그 안에서 기한 있는 것 먼저 / [확인만]은 최신순
  const news = [...db.news].sort((a, b) => (a.kind === b.kind ? (a.due ? 0 : 1) - (b.due ? 0 : 1) || b.date.localeCompare(a.date) : a.kind === "할 일 있음" ? -1 : 1));

  /* ---------- D. 상세 (작은 탭 3개: 기록·확인 요청 / 권장 다음 행동 / 연계 추천) ---------- */
  // 오늘의 목록에 오른 이유: 제목 · AI 메모에서 찾은 것 · 나빠진 것 막대. 오늘 상세와 어르신 기록이 같이 써요 (채은 12/15)
  const whyRow = (e: Elder, mx: TodayItem | undefined) => (
          <div className="whyrow">
            <div className="why2">
              {mx ? <p className="why-r">{sayReason(mx.reason)}</p> : <h4>최근 기록</h4>}
              {/* 채은 12/15: 하루치 메모 상자는 빼고, 막대 줄마다 근거 한 줄 (WorseBars) */}
            </div>
            <WorseBars key={e.id} elder={e} first={mx?.item} />
          </div>
  );
  // 채은 12/15 "류정식 어르신 한 명에게만 먼저": 할 일 셋을 오른쪽 칸 탭으로 · [다 봤어요] · 기록 화면 두 칸
  const isTry = (e: Elder) => e.id === TRY_ID;
  const addMd = (m: string, n: number) => { const [a, b] = m.split("/").map(Number), d = new Date(Date.UTC(2026, a - 1, b + n)); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
  const review = async (id: string, until?: string) => { if (await run(() => api.sendFeedback(id, { kind: "확인", date: DEMO_TODAY.md, ...(until ? { until, note: `${until}에 다시` } : { note: "다음 기록 들어오면 다시" }) }))) setRevisit(null); };
  const loadPrep = async (e: Elder) => {
    setPrep({ id: e.id, st: "load", qs: [] });
    try { const qs = await api.visitQuestions(e); setPrep({ id: e.id, st: "ok", qs }); } catch { setPrep({ id: e.id, st: "fail", qs: [] }); }
  };
  const openSide = (e: Elder, k: "ask" | "next" | "link") => { setLinkOf(e.id); setSideTab(k); if (k === "next" && isTry(e) && prep?.id !== e.id) loadPrep(e); };
  // 화면에는 [연계 추천]만 보이고, 확인 요청·상담 준비는 ⋯ 안에 있어요 (혜림 12/16)
  const checkTodo = (k: string) => {
    const next = doneTodos.includes(k) ? doneTodos.filter((x) => x !== k) : [...doneTodos, k]; setDoneTodos(next);
    try { localStorage.setItem(DONE_KEY, JSON.stringify(next)); } catch { /* 저장이 막혀 있으면 이번 화면에서만 남아요 */ }
  };
  // [요청]: 아우리 로딩 화면을 2초 보여 준 뒤 창을 닫아요. 못 보내면 창과 쓴 내용은 그대로 남아요
  const sendReq = async (e: Elder, topic: string) => {
    if (sending) return;
    setReqError(""); setSending(true);
    const [ok] = await Promise.all([run(() => api.sendCheckRequest({ elderId: e.id, topic, note: (reqNotes[e.id] ?? "").trim(), date: DEMO_TODAY.md }), false), new Promise((r) => setTimeout(r, 2000))]);
    if (ok) { setReqOpen(null); setReqNotes((m) => ({ ...m, [e.id]: "" })); setAskOpen(null); }
    else setReqError("요청을 보내지 못했어요. 쓴 내용은 남아 있어요. 다시 눌러 주세요.");
    setSending(false);
  };
  const goWork = (e: Elder, k: "ask" | "next") => { setMenuOf(null); openSide(e, k); };
  const moreMenu = (e: Elder, x: TodayItem | undefined) => {
    const f = x && db.feedback[x.elderId], inList = Boolean(x && svcOf(e) === "서비스중"), open = menuOf === e.id;
    return (
      <span className="hmore">
        <button aria-expanded={open} aria-label="다른 처리" onClick={() => setMenuOf(open ? null : e.id)}>⋯</button>
        {open && <span className="hmenu" role="menu">
          {inList && x && !f && <>
            <button role="menuitem" onClick={() => { setMenuOf(null); setFbOpen({ id: x.elderId, kind: "수정", why: "", note: "" }); }}>순서 바꿈<small>기록만 남고 순서는 다음 계산 때 점수대로</small></button>
            <button role="menuitem" onClick={() => { setMenuOf(null); setFbOpen({ id: x.elderId, kind: "무시", why: "", note: "" }); }}>이번 주 제외<small>{sundayOf(DEMO_TODAY.md)}까지 목록에서 빠져요</small></button>
          </>}
          <button role="menuitem" onClick={() => goWork(e, "ask")}>확인 요청<small>생활지원사에게 물어봐요</small></button>
          <button role="menuitem" onClick={() => goWork(e, "next")}>상담 준비<small>만나서 여쭤볼 질문을 만들어요</small></button>
          <button role="menuitem" className="up" onClick={() => { setMenuOf(null); setReg({ elderId: e.id, from: null }); }}>긴급으로 올리기</button>
        </span>}
      </span>
    );
  };
  // 이름 줄 오른쪽: [확인함] + ⋯ (순서 바꿈 · 이번 주 제외 · 긴급으로 올리기) · 채은 12/15
  const headActs = (e: Elder, x: TodayItem | undefined) => {
    const f = x && db.feedback[x.elderId], inList = Boolean(x && svcOf(e) === "서비스중");
    return (
      <span className="hacts">
        {inList && x && !f && <button className="hok" onClick={async () => { if (isTry(e)) { setRevisit(revisit === e.id ? null : e.id); return; } await run(() => api.sendFeedback(x.elderId, { kind: "확인", date: DEMO_TODAY.md })); }} title="목록에서 빠져요. 새 신호 기록이 들어오면 다시 들어와요">{isTry(e) ? "검토 완료" : "확인함"}</button>}
        {isTry(e) && revisit === e.id && !f && <div className="rv" role="dialog" aria-label="다시 볼 날"><b>언제 다시 볼까요?</b><small>같은 내용이면 그날까지 안 올라와요 · 더 나빠지면 바로 올라와요</small>
          <div><button onClick={() => review(e.id, addMd(DEMO_TODAY.md, 7))}>1주 뒤 <small>{addMd(DEMO_TODAY.md, 7)}</small></button><button onClick={() => review(e.id, addMd(DEMO_TODAY.md, 14))}>2주 뒤 <small>{addMd(DEMO_TODAY.md, 14)}</small></button><button onClick={() => review(e.id)}>다음 기록 들어오면</button></div>
          <button className="link" onClick={() => setRevisit(null)}>취소</button></div>}
        {moreMenu(e, x)}
      </span>
    );
  };
  // 이름 줄 바로 아래 한 줄: 처리한 결과와 되돌리기, 또는 이유 고르기. 글이 길어서 이름 줄에 넣으면 이름이 눌려요 (혜림 12/16)
  const headNote = (e: Elder, x: TodayItem | undefined) => {
    if (!x) return null;
    if (db.feedback[e.id]) return svcOf(e) === "서비스중" ? <div className="dh-note">{feedback(x)}</div> : null;
    return fbOpen?.id === e.id ? feedback(x) : null;
  };
  // 확인 요청·상담 준비 내용: 오늘 상세 아래(지금 방식)와 오른쪽 칸(류정식 시험) 둘 다 이걸 써요
  const workBody = (e: Elder, dtab: "ask" | "next") => {
    const hasRecords = e.records.length > 0, reqNote = reqNotes[e.id] ?? "", setReqNote = (t: string) => setReqNotes((m) => ({ ...m, [e.id]: t }));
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
          : <div className="cause" style={{ background: "var(--bg)" }}><IconWhy /><div><b>원인: {e.cause === "모르겠어요" ? "생활지원사도 “모르겠어요”라고 답했어요" : causesOf(e).length ? `${causesOf(e).map((c) => c.text).join(" · ")} (메모에서 찾음 · 임시)` : "아직 기록이 없어요"}</b><span className="muted">그래서 확인 요청을 보낼 수 있어요</span></div></div>}
        {opens.map((r) => (
          <div key={r.topic} className="req"><b>확인 요청 · {r.topic} · {r.date} · 답 기다리는 중</b>{r.note && <span className="muted">덧붙인 말: &ldquo;{r.note}&rdquo;</span>}
            {DEMO && <span className="demo-ans"><small>시연용 · 생활지원사 답이 온 것처럼:</small>{DEMO_ANSWERS.map((a) => <button key={a} className="chip sm" onClick={() => run(() => api.answerRequest(e.id, r.topic, a))}>{a}</button>)}</span>}</div>
        ))}
        {/* 확인 요청에 온 답: 생활지원사가 고르거나 말한 글 그대로 (12/14 은혜) · 어디에 저장할지는 은혜·채은이 정하는 중 */}
        {Object.entries(db.answers ?? {}).filter(([k]) => k.startsWith(`${e.id}|`)).map(([k, a]) => (
          <div key={k} className="req ans"><b>확인 요청 답 · {k.split("|")[1]} · {a.date}{a.at && ` ${a.at}`}</b><span>&ldquo;{a.text}&rdquo;</span></div>
        ))}
        <div className="topics" role="group" aria-label="확인 요청 주제 12개">{TOPICS.map((t) => { const st = stOf(t); return <button key={t} className={`chip sm ${topic === t ? "on" : ""}`} disabled={Boolean(st)} title={st || `${t} 확인 요청`} onClick={() => setReqTopic(t)}>{t}{st && <small> · {st}</small>}</button>; })}</div>
        {reqOpen === e.id ? (
          <div className="req"><div className="lab">주제: {topic} · 자동으로 붙는 내용 (이미 아는 것)</div>
            <ul className="known"><li>{nameOf(e.id)} ({e.id}) · {e.group}돌봄군 · {guOf(e)} {e.dong}</li>{mx && <li>{mx.reason}</li>}{last && <li>{last.date} 기록: &ldquo;{last.text}&rdquo;</li>}<li>원인: {causeKnown ? e.cause : e.cause === "모르겠어요" ? "생활지원사도 모름" : causesOf(e).length ? `${causesOf(e).map((c) => c.text).join(" · ")} (메모에서 찾음 · 임시)` : "기록 없음"}</li></ul>
            <input maxLength={80} value={reqNote} onChange={(ev) => setReqNote(ev.target.value)} placeholder="더 묻고 싶은 것 (선택) 예: 치아 상태도 봐 주세요" aria-label="더 묻고 싶은 것" />
            {reqError && <div className="srmsg" role="alert">{reqError}</div>}
            <div className="fbacts"><button className="ghost" onClick={() => setReqOpen(null)}>취소</button>
              <button className="btn sm pri" disabled={sending} onClick={() => sendReq(e, topic)}>요청</button></div>
          </div>
        ) : <button className="btn sm pri" style={{ alignSelf: "flex-start", padding: "0 16px" }} disabled={Boolean(stOf(topic))} onClick={() => { setReqError(""); setReqOpen(e.id); }}>생활지원사에게 확인 요청 · {topic}</button>}
      </>
    );
    // 류정식 시험 (채은 12/15): ① 무엇을 물어볼지 ② 더 묻고 싶은 것 ③ 보내기 · 같이 보내는 내용은 접어 둬요
    if (isTry(e) && !em) {
      const cs = causesOf(e);
      ask = (
        <div className="tq">
          <div className="tq-cause"><small>{causeKnown ? "생활지원사가 답한 원인" : e.cause === "모르겠어요" ? "원인" : "메모에서 찾은 원인 · 임시"}</small>
            <b>{causeKnown ? e.cause : e.cause === "모르겠어요" ? "생활지원사도 “모르겠어요”라고 답했어요" : cs.length ? cs.map((c) => c.text).join(" · ") : "아직 몰라요"}{!causeKnown && cs[0]?.date && <span> ({cs[0].date})</span>}</b></div>
          {opens.map((r) => (
            <div key={r.topic} className="req"><b>확인 요청 · {r.topic} · {r.date} · 답 기다리는 중</b>{r.note && <span className="muted">덧붙인 말: &ldquo;{r.note}&rdquo;</span>}
              {DEMO && <span className="demo-ans"><small>시연용 · 생활지원사 답이 온 것처럼:</small>{DEMO_ANSWERS.map((a) => <button key={a} className="chip sm" onClick={() => run(() => api.answerRequest(e.id, r.topic, a))}>{a}</button>)}</span>}</div>
          ))}
          {Object.entries(db.answers ?? {}).filter(([k]) => k.startsWith(`${e.id}|`)).map(([k, a]) => (
            <div key={k} className="req ans"><b>확인 요청 답 · {k.split("|")[1]} · {a.date}{a.at && ` ${a.at}`}</b><span>&ldquo;{a.text}&rdquo;</span></div>
          ))}
          <h5 className="tq-st"><i>1</i>무엇을 물어볼까요</h5>
          <div className="tq-g" role="group" aria-label="확인 요청 주제 12개">{TOPICS.map((t) => { const st = stOf(t); return <button key={t} className={topic === t ? "on" : ""} aria-pressed={topic === t} disabled={Boolean(st)} title={st || `${t} 확인 요청`} onClick={() => setReqTopic(t)}>{t}{st && <small>{st.startsWith("답 기다") ? "답 기다림" : "답 옴"}</small>}</button>; })}</div>
          <h5 className="tq-st"><i>2</i>더 묻고 싶은 것 <small>(선택)</small></h5>
          <input className="tq-in" maxLength={80} value={reqNote} onChange={(ev) => setReqNote(ev.target.value)} placeholder="예: 치아 상태도 봐 주세요" aria-label="더 묻고 싶은 것" />
          <details className="tq-known"><summary>같이 보내는 내용 보기</summary>
            <ul className="known"><li>{nameOf(e.id)} ({e.id}) · {e.group}돌봄군 · {guOf(e)} {e.dong}</li>{mx && <li>{mx.reason}</li>}{last && <li>{last.date} 기록: &ldquo;{last.text}&rdquo;</li>}<li>원인: {causeKnown ? e.cause : cs.length ? `${cs.map((c) => c.text).join(" · ")} (메모에서 찾음 · 임시)` : "기록 없음"}</li></ul></details>
          {reqError && <div className="srmsg" role="alert">{reqError}</div>}
          <button className="btn pri tq-send" disabled={sending || Boolean(stOf(topic))} onClick={() => sendReq(e, topic)}>요청</button>
          <p className="tq-note">생활지원사 화면의 이 어르신 칸에 &ldquo;확인 요청&rdquo;으로 떠요{DEMO && " · 지금은 예시 모드에서만"}</p>
        </div>
      );
    }
    const reqDisabled = em ? "긴급은 전화로" : "";
    const prepView = prep?.id === e.id && (
      <div className="prep" aria-live="polite">
        <div className="prep-h"><span className="ai-tag">AI</span><b>{isTry(e) ? "방문 때 여쭤볼 질문" : "만나서 여쭤볼 질문"}</b></div>
        {prep.st === "load" ? <p className="muted">AI가 기록을 읽고 있어요…</p>
          : prep.st === "fail" ? <p className="muted">질문을 만들지 못했어요. 최근 기록을 봐 주세요</p>
          : !prep.qs.length ? <p className="muted">최근 4주에 달라진 기록이 없어요</p>
          : <ol>{prep.qs.map((x) => <li key={x.q}><b>{x.q}</b><span className="muted">근거: {x.why}</span></li>)}</ol>}
        {prep.st === "ok" && prep.qs.length > 0 && <p className="prep-foot">AI가 만든 질문이에요. 근거를 함께 봐 주세요{DEMO && " · 예시 모드는 기록 글에서 뽑은 예시예요"}</p>}
      </div>
    );
    return <>
          {dtab === "ask" && (hasRecords ? <div className="dsec">{ask}</div> : <div className="box muted">기록이 쌓이면 확인 요청을 보낼 수 있어요</div>)}
          {dtab === "next" && isTry(e) && <div className="dsec tq-prep">{prepView}</div>}
          {dtab === "next" && !isTry(e) && (
            <div className="dsec"><h4>다음에 할 일 고르기 <small>업무매뉴얼에 있는 행동만</small></h4>
              <div className="nexts">{NEXT_ACTIONS.map((n, i) => {
                if (!hasRecords && n !== "방문 상담") return null;
                if (i === 0) return <button key={n} disabled={Boolean(reqDisabled)} onClick={() => { setReqOpen(e.id); setSideTab("ask"); }}>{n}{reqDisabled && <><br /><small>{reqDisabled}</small></>}</button>;
                if (i === 5) return <button key={n} className="go" onClick={() => { setLinkOf(e.id); setSideTab("link"); }}>{n} ▸</button>;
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
              {prepView}</div>
          )}
    </>;
  };
  const detail = (e: Elder) => {
    const hasRecords = e.records.length > 0, wide = !listOpen && linkOf !== e.id;
    const mx = db.today.find((m) => m.elderId === e.id), em = db.emergencies.find((z) => z.elderId === e.id && z.status !== "오분류");
    const one = (body: ReactNode) => (linkOf === e.id ? linkPage(e) : body);
    const linkBtn = linkOf !== e.id && <button className="nx-go auri" onClick={() => { openSide(e, "link"); setNewLinks((ids) => ids.filter((id) => id !== e.id)); }}><Auri className="nx-bot" /><b>연계 추천<i className="ai-mini">AI</i>{newLinks.includes(e.id) && <span className="activity-dot w03" aria-label="새 추천" />}</b><small>아우리가 같이 찾아 줄게요</small><i aria-hidden="true">›</i></button>;
    return (
      <div id="activity-detail" className={`panel det ${highlightFor(e.id, "record")}`}>
        {backRec ? <button className="det-back" onClick={() => { setTab(backRec.tab); setRec(backRec); setBackRec(null); setBack(null); }}>← {nameOf(backRec.id)} 기록으로 돌아가기</button> : back && <button className="det-back" onClick={() => { setTab(back); setBack(null); }}>← {NAV.find(([k]) => k === back)?.[1] ?? "앞 화면"} 화면으로 돌아가기</button>}
        <div className="dhead">{isTry(e) && (!listOpen || linkOf === e.id) && <button className="to-list" onClick={() => { setListOpen(true); setLinkOf(null); }}>‹ 목록 {inList.length}</button>}<Image className="av av-img" src={avatarOf(e.id)} alt="" width={48} height={48} unoptimized /><div>{isTry(e) && listOpen ? <button className="dname" title="꽉 찬 화면으로 보기" onClick={() => { setListOpen(false); setLinkOf(null); }}>{nameOf(e.id)}</button> : <b>{nameOf(e.id)}</b>}<span className="muted" title={`${e.id} · ${guOf(e)} · 담당 생활지원사 ${e.worker}`}>{e.age ? `${e.age}세 ${e.sex ?? ""} · ` : ""}{e.dong}{e.group === "중점" || isTry(e) ? ` · ${e.group}돌봄군` : ""} · 생활지원사 {e.worker}</span>{(e.links ?? []).filter((l) => l.state === "진행").map((l) => <button key={l.kind} className="lk-now" onClick={() => openSide(e, "link")} title="연계 추천 탭에서 보기">✓ 연계 중 <b>{l.org ?? l.kind}</b> · {l.date} 선택</button>)}</div>
          <div className="dh-r"><div className="dh-acts">{svcOf(e) !== "서비스중" && <span className="badge brand">{svcOf(e)}{e.svcNote ? ` · ${e.svcNote}` : ""}</span>}{em && <span className="badge attn">긴급 처리 중</span>}{linkOf !== e.id && <button className="zoom-btn" aria-pressed={wide} onClick={() => { setListOpen(wide); setLinkOf(null); }} title={wide ? "오늘의 목록과 같이 봐요" : "목록을 접고 이 어르신을 넓게 봐요"}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={wide ? "M10 4v6H4M14 20v-6h6M10 10L4 4M14 14l6 6" : "M14 4h6v6M10 20H4v-6M20 4l-6 6M4 20l6-6"} /></svg>{wide ? "줄이기" : "확대"}</button>}{headActs(e, mx)}</div>
            {isTry(e) && <div className="mid-tabs" role="tablist">{([["why", "오늘 이유"], ["rec", "기록"]] as const).map(([t, n]) => <button key={t} role="tab" aria-selected={midTab === t && linkOf !== e.id} className={midTab === t && linkOf !== e.id ? "on" : ""} onClick={() => { setMidTab(t); setRecFocus(null); setLinkOf(null); }}>{n === "오늘 이유" ? "오늘 확인할 점" : n}</button>)}</div>}</div></div>
        {headNote(e, mx)}
        <div className="dscroll">
        {one(isTry(e) && midTab === "rec" ? recEl(e, null, "", true) : <>
        {isNewcomer(e) && <div className="newcomer"><span className="tag-new">새</span>새 대상자 — 개시 {e.start} ({daysSince(e.start!)}일째). 평소 기록이 적어 비교가 어려워요</div>}
        {isTry(e) && hasRecords ? <>
          <TryToday e={e} next={linkBtn} main={mx?.item} back={mx?.back} onWeeks={(it) => { setRecFocus(it); setMidTab("rec"); }} reviewed={db.feedback[e.id]?.kind === "확인" ? db.feedback[e.id].date : mx?.back} fb={db.feedback[e.id]}
            requests={Object.entries(db.requests).filter(([k]) => k.startsWith(`${e.id}|`)).map(([, q]) => ({ topic: q.topic, date: q.date }))} doneTodos={doneTodos} onCheck={checkTodo}
            onGo={(k, topic) => { if (k === "link") { openSide(e, k); return; } if (topic) setReqTopic(topic); setReqError(""); setAskOpen(e.id); }} /></>
        : hasRecords ? whyRow(e, mx) : <div className="box record-state"><b>아직 기록이 없어요</b><span>첫 방문 기록이 들어오면 여기에 쌓여요.</span></div>}
        {e.reports?.length ? (
          <div className="dsec sw-report"><h4>전담복지사 보고 <small>긴급은 아니에요 · 판단은 전담복지사가 해요</small></h4>
            {e.reports.map((r) => (
              <div key={r.date + r.text} className="swr"><span className="tx"><b>{r.date}</b> {r.text}</span>
                <button className="up-btn" onClick={() => setReg({ elderId: e.id, from: `${r.date} 기록: ${r.text}` })}>긴급으로 올리기</button></div>
            ))}
          </div>
        ) : null}
        {!isTry(e) && linkBtn && <div className="nx-row">{linkBtn}</div>}
        {/* 채은 12/15: 이유·점수·확인할 것·담당은 제목·순위·확인 요청과 겹쳐서 빼고, 지난 기록·가족·욕구·재사정 초안은 어르신 기록에 있어서 링크 하나로 */}
        {/* 아래가 비지 않게 최근 기록을 바로 보여 줘요 (혜림 12/16) */}
        {!isTry(e) && e.records.some((r) => r.text && !/특이사항 없음/.test(r.text)) && <div className="cr embed dt-rec"><TaggedNotes key={e.id} e={e} /></div>}
        </>)}
        </div>
      </div>
    );
  };

  /* ---------- G. 재사정 초안 (B 요구사항 버전 3 · 채은 12/14 메시지) ----------
     문항마다: 문항 · 작년 답 · 표시 · 시작 기록 → 최근 기록. 표시는 5가지(나빠진 기록 있음 / 나빠졌다가 돌아옴 / 좋아진 기록 있음 / 달라진 기록 있음 / 참고).
     지금 더미 기록에는 태그(문항 번호)가 아직 없어서 "아직 태그를 붙이지 않은 기록이에요" 한 줄 + 접힌 칸만 보여요. 점수 칸은 비워요 */
  const draft = (e: Elder) => {
    const c = cases.find((x) => x.elderId === e.id && x.kind === "재사정 도래");
    const tagged = hasTags(e), { rows, loose } = draftRows(e);
    const diff = rows.filter((x) => x.mark !== "none" && x.mark !== "same"), same = rows.filter((x) => x.mark === "same"), none = rows.filter((x) => x.mark === "none");
    type Row = (typeof rows)[number];
    const line = (m?: Row["marks"][number]) => m && <><b>{m.r.date}</b> &ldquo;{m.quote}&rdquo;</>;
    const before = (list: Row[]) => <table className="dr-t"><thead><tr><th>문항</th><th>작년 답</th></tr></thead><tbody>
      {list.map((x) => <tr key={x.q}><td><b>{x.q}</b> {x.name}</td><td>{x.before}</td></tr>)}</tbody></table>;
    return (
      <div className="draft">
        <div className="basis"><IconCalendar />기준: {tagged && !e.marks ? "11/23" : e.marks ? "최근 4주" : e.first ? `${e.firstYear ?? ""}${e.firstYear ? "/" : ""}${e.first}` : "첫 기록"} ~ {DEMO_TODAY.md} 기록{tagged && !e.marks ? " (임시 태그)" : ""} · 평소와 비교한 표시예요 · 점수는 면접 뒤 전담복지사가 매겨요</div>
        {c && <div className="muted">재사정 {c.date}{c.overdue ? " · 기한 지남" : c.due ? ` (원래 기한 ${md(c.due)})` : ""}{c.note ? ` · ${c.note}` : ""}</div>}
        {tagged ? <>
          {!diff.length ? <div className="box">최근 4주 기록에 평소와 달라진 이야기가 없어요</div> : <table className="dr-t dr-main"><thead><tr><th>달라진 문항 {diff.length}개</th><th>작년 답</th><th>시작 기록 → 최근 기록</th><th>점수</th></tr></thead><tbody>
            {diff.map((x) => <tr key={x.q}><td><b>{x.q}</b> {x.name}<span className={`dr-m ${x.mark === "나빠진 기록 있음" ? "bad" : ""}`}>{x.mark}</span></td><td>{x.before}</td>
              <td><div>{line(x.from)}</div>{x.last !== x.from && <div>→ {line(x.last)}</div>}
                {x.marks.length > 2 && <details><summary>더 보기 (모두 {x.marks.length}건)</summary>{x.marks.map((m, i) => <div key={i}>{line(m)}{m.dir !== "나빠짐" && ` · ${m.dir}`}</div>)}</details>}</td>
              <td className="dr-score" aria-label="점수 (비워 둠)" /></tr>)}
          </tbody></table>}
          {same.length > 0 && <details className="dr-grp" open={!diff.length}><summary>달라진 기록 없는 문항 {same.length}개</summary>
            <table className="dr-t"><thead><tr><th>문항</th><th>작년 답</th><th>최근 기록</th></tr></thead><tbody>
              {same.map((x) => <tr key={x.q}><td><b>{x.q}</b> {x.name}</td><td>{x.before}</td><td>{line(x.last)}</td></tr>)}</tbody></table></details>}
          <details className="dr-grp"><summary>기록 없는 문항 {none.length}개 · 면접 때 확인</summary>{before(none)}</details>
          {loose.length > 0 && <details className="dr-grp"><summary>문항에 안 붙은 기록 {loose.length}개 (식사량·약 거름·잠)</summary>
            <ul>{loose.map((m, i) => <li key={i}>{line(m)} <span className="badge gray">{m.item}</span></li>)}</ul></details>}
        </> : <>
          <div className="box">아직 태그를 붙이지 않은 기록이에요</div>
          <details className="dr-grp" open><summary>작년 답 {SURVEY_Q.length}문항 보기</summary>{before(rows)}</details>
        </>}
      </div>
    );
  };

  /* ---------- F. 연계 추천 (B 요구사항 버전 2 F절: 이유 → 이어질 도움 → 카드 최대 3장 · 결정은 전담복지사) ---------- */
  const LK_LABEL: Partial<Record<LinkKind, string>> = { 생활지원: "푸드뱅크·푸드마켓", 특화: "정신건강복지센터", 사회참여: "경로당·복지관" };
  const linkCard = (e: Elder, k: LinkKind, why: Cause) => {
    const cause = why.text;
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
    const save = async (links: LinkRec[], rejected: string[], note: string) => { if (await run(() => api.saveLinks(e.id, links, rejected, note))) { setAdopt(null); setReject(null); } };
    // 류정식 시험 (채은 12/15 받은 그림): 기관 한 곳 · 큰 [이 후보 선택] · [이 후보 제외] · 근거/연락처/다른 후보는 줄로 접기
    if (isTry(e)) {
      const top = insts[0] ?? wide[0], rest = all.filter((o) => o !== top), alcohol = k === "특화" && /술 냄새|술병|막걸리|빈 병|술을|약을 너무|과다/.test(`${cause} ${memos(e).filter((r) => daysSince(r.date) <= 28).map((r) => r.text).join(" ")}`);
      const pick = (org: string) => save([...(e.links ?? []), { kind: k, org, date: DEMO_TODAY.md, state: "진행" }], e.rejected ?? [], `연계 채택 · ${k} · ${org}`);
      return (
        <div key={k} className="lk2">
          <div className="lk2-card">
            <div className="lk2-h"><div><b>{top?.name ?? `${gu} 기관`}</b><small>{k === "특화" ? "특화 · 정신건강" : k}</small></div><span className="lk2-at">{top && insts.includes(top) ? `대구 ${gu}` : "대구 전체"}</span></div>
            <p className="lk2-s">고른 이유: {cause}{why.quote && <> · {why.date} 메모 &ldquo;{why.quote.replace(/["“”]/g, "")}&rdquo;</>}{alcohol && " · 알코올 상담 여부는 센터에 확인"}</p>
            {other && <p className="lk2-s muted">등급을 받으면 노인맞춤돌봄과 함께 못 써요 (사업안내 5쪽) · 어르신 동의 필요 (54쪽)</p>}
            {rj ? (
              <div className="fbbox"><div className="lab">제외 이유</div>
                <div className="chips">{REJECT_WHY.map((w) => <button key={w} className={`chip sm ${rj.why === w ? "on" : ""}`} onClick={() => setReject({ ...rj, why: w })}>{w}</button>)}</div>
                {rj.why === "기타" && <input maxLength={40} value={rj.etc} onChange={(ev) => setReject({ ...rj, etc: ev.target.value })} placeholder="직접 쓰기" aria-label="제외 이유 직접 쓰기" />}
                <div className="fbacts"><button className="ghost" onClick={() => setReject(null)}>취소</button>
                  <button className="btn sm pri" disabled={!rj.why || (rj.why === "기타" && !rj.etc.trim())} onClick={() => rj.why === "이미 받고 계심"
                    ? save([...(e.links ?? []), { kind: k, date: DEMO_TODAY.md, state: "이미" }], e.rejected ?? [], `연계 거절 · ${k} · 이미 받고 계심`)
                    : save(e.links ?? [], [...(e.rejected ?? []), k], `연계 거절 · ${k} · ${rj.why === "기타" ? rj.etc.trim() : rj.why}`)}>제외 저장</button></div></div>
            ) : (
              <div className="lk2-btns"><button className="btn pri" disabled={!top} onClick={() => top && pick(top.name)}>이 후보 선택</button><button className="link" onClick={() => setReject({ id: e.id, kind: k, why: "", etc: "" })}>이 후보 제외</button></div>
            )}
          </div>
          <details className="lk2-row"><summary>추천 근거 {recs.length}건 보기</summary>
            <p className="muted">{mx ? mx.reason : "최근 기록"}</p>
            <ul className="lk-recs">{recs.map((r, i) => <li key={i}>{r.date} {r.way ?? ""} &ldquo;{r.text}&rdquo;</li>)}</ul></details>
          <details className="lk2-row"><summary>기관 연락처 보기</summary>
            <ul className="lk-insts">{(top ? [top] : []).map((o) => <li key={o.name}><b>{o.name}</b>{o.tel && ` · ${o.tel}`}{o.addr ? ` · ${o.addr}` : " · 주소 미확인"}{o.basis && <small> ({o.basis})</small>}</li>)}</ul>
            <p className="muted">{F7[k] ?? ""}</p></details>
          {rest.length > 0 && <details className="lk2-row"><summary>다른 후보 {rest.length}곳 보기</summary>
            {rest.map((o) => <p key={o.name} className="lk2-alt"><span><b>{o.name}</b>{o.tel && ` · ${o.tel}`}<small className="muted"> {insts.includes(o) ? gu : "대구 전체"}</small></span><button className="link" onClick={() => pick(o.name)}>이 후보 선택</button></p>)}</details>}
        </div>
      );
    }
    const T = isTry(e); // 류정식 시험 (채은 12/15 "따닥따닥 많다"): 기관 · 한 줄 · 채택/거절, 나머지는 [근거·연락처]
    return (
      <div key={k} className={`lk ${other ? "other" : ""} ${T ? "lite" : ""}`}>
        {T ? <div className="lk-h"><b>{all.length === 1 ? all[0].name : `${gu} ${LK_LABEL[k] ?? "기관"} ${insts.length}곳${wide.length ? ` + 대구 전체 ${wide.length}곳` : ""}`}</b><small>{k}</small></div> : <div className="lk-h"><b>■ {k.replace(" · ", " (")}{k.includes(" · ") ? ")" : ""}</b>
          <span className="lk-org">{all.length === 1 ? <>{all[0].name} · {all[0].tel}</> : <>{gu} {LK_LABEL[k] ?? "기관"} {insts.length}곳{wide.length ? ` + 대구 전체 ${wide.length}곳` : ""}</>}</span></div>}
        {!T && <>
        {other
          ? <div className="lk-f7">타 서비스 연계: ☑ 의뢰 필요 → {insts[0]?.name.split(" ")[0] ?? "공단 지사"} / 장기요양 인정 신청</div>
          : <div className="lk-f7">{F7[k]}{k === "특화" && insts[0] ? ` · 제공자 ${insts[0].name}` : ""}</div>}
        {/* AI 목표·상세 문장이 들어올 자리 (비서 3 연결 뒤 · AI 꼬리표와 함께) */}
        <div className="lk-ev"><b>근거:</b> {mx ? mx.reason.replace(/ \(.*\)$/, "") : "최근 기록"} · 이유: {cause}{why.quote ? <span className="q">{why.date} 메모 &ldquo;{why.quote}&rdquo;</span> : q && <span className="q">{q.date} &ldquo;{q.text.length > 46 ? `${q.text.slice(0, 46)}…` : q.text}&rdquo;</span>}</div>
        {other && <ul className="lk-warn"><li>어르신 동의가 필요해요 (사업안내 54쪽)</li><li>등급을 받으시면 노인맞춤돌봄과 함께 이용할 수 없어요 (사업안내 5쪽)</li>{e.group === "일반" && <li>돌봄군 전환(일반 → 중점)도 함께 검토해 보세요</li>}</ul>}
        {k === "특화" && /술 냄새|술병|막걸리|빈 병|술을|약을 너무|과다/.test(`${cause} ${memos(e).filter((r) => daysSince(r.date) <= 28).map((r) => r.text).join(" ")}`) && <div className="lk-warn1">알코올 상담 여부는 센터에 확인</div>}
        {k === "사회참여" && (e.group === "일반"
          ? <div className="facts"><div>일반돌봄군 한도<b>월 16시간 미만</b></div><div>현재 계획<b>12시간 <span className="dm">더미</span></b></div><div>남은 여유<b>약 4시간</b></div></div>
          : <div className="alert"><small>확인 필요</small>중점돌봄군 시간 한도는 따로 확인해 주세요</div>)}
        {k === "건강지원 · 치매안심센터" && <details className="lk-more"><summary>▸ 프로그램 보기</summary><p>프로그램 목록 자료는 아직 없어요 · 안내 전 센터에 확인 ({insts[0]?.basis})</p></details>}
        </>}
        {T && <p className="lk-1">{k === "특화" && /술 냄새|술병|막걸리|빈 병|술을|약을 너무|과다/.test(`${cause} ${memos(e).filter((r) => daysSince(r.date) <= 28).map((r) => r.text).join(" ")}`) ? "알코올 상담 여부는 센터에 확인" : other ? "등급을 받으면 노인맞춤돌봄과 함께 못 써요 (사업안내 5쪽)" : F7[k]}</p>}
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
        <details className="lk-more"><summary>{T ? "▸ 근거·연락처" : "▸ 더 보기 · 근거 기록 모두 · 주소 · 자료 기준일"}</summary>
          {T && <div className="lk-in">        {other           ? <div className="lk-f7">타 서비스 연계: ☑ 의뢰 필요 → {insts[0]?.name.split(" ")[0] ?? "공단 지사"} / 장기요양 인정 신청</div>           : <div className="lk-f7">{F7[k]}{k === "특화" && insts[0] ? ` · 제공자 ${insts[0].name}` : ""}</div>}         {/* AI 목표·상세 문장이 들어올 자리 (비서 3 연결 뒤 · AI 꼬리표와 함께) */}         <div className="lk-ev"><b>근거:</b> {mx ? mx.reason.replace(/ \(.*\)$/, "") : "최근 기록"} · 이유: {cause}{why.quote ? <span className="q">{why.date} 메모 &ldquo;{why.quote}&rdquo;</span> : q && <span className="q">{q.date} &ldquo;{q.text.length > 46 ? `${q.text.slice(0, 46)}…` : q.text}&rdquo;</span>}</div>         {other && <ul className="lk-warn"><li>어르신 동의가 필요해요 (사업안내 54쪽)</li><li>등급을 받으시면 노인맞춤돌봄과 함께 이용할 수 없어요 (사업안내 5쪽)</li>{e.group === "일반" && <li>돌봄군 전환(일반 → 중점)도 함께 검토해 보세요</li>}</ul>}         {k === "특화" && /술 냄새|술병|막걸리|빈 병|술을|약을 너무|과다/.test(`${cause} ${memos(e).filter((r) => daysSince(r.date) <= 28).map((r) => r.text).join(" ")}`) && <div className="lk-warn1">알코올 상담 여부는 센터에 확인</div>}         {k === "사회참여" && (e.group === "일반"           ? <div className="facts"><div>일반돌봄군 한도<b>월 16시간 미만</b></div><div>현재 계획<b>12시간 <span className="dm">더미</span></b></div><div>남은 여유<b>약 4시간</b></div></div>           : <div className="alert"><small>확인 필요</small>중점돌봄군 시간 한도는 따로 확인해 주세요</div>)}         {k === "건강지원 · 치매안심센터" && <details className="lk-more"><summary>▸ 프로그램 보기</summary><p>프로그램 목록 자료는 아직 없어요 · 안내 전 센터에 확인 ({insts[0]?.basis})</p></details>} </div>}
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
    const causes = causesOf(e), causeKnown = causes.length > 0, answered = causeKnown && !causes[0].quote;
    const plans = causes.map((c) => ({ c, ...planFor(c.text) })), asked = plans.flatMap((x) => x.kinds);
    // 연계를 채택한 날보다 뒤에 "소량" 기록이 또 들어왔으면 = 연계 중인데 다시 나빠짐
    const lastLow = [...e.records].reverse().find((r) => r.meal === "소량")?.date;
    const linking = (e.links ?? []).filter((l) => l.state === "진행" && lastLow && lt(l.date, lastLow));
    // 카드 고르기 (채은 12/14): ① 이유 버튼 카드 → ② 2주 이상 나빠짐 카드 (기억·인지 → 치매안심센터, 기분·정서 → 특화)
    //   → ③ 술·약 신호가 있는 분은 특화. 같은 카드는 한 장만 · 모두 합쳐 3장까지
    const streak = (item: string) => (e.worseStreaks ?? []).find((x) => x.항목 === item && x.주 >= 2);
    const drink = (e.neglectSignals ?? []).filter((x) => x.술약).at(-1);
    // 근거 메모는 그 항목이 나빠졌다고 적힌 가장 최근 기록으로 (가장 최근 기록이 "별일 없어요"일 수 있어요)
    const why = (item: string, n: number): Cause => { const m = itemMarks(e).filter((x) => x.item === item && x.dir === "나빠짐").at(-1); return { text: `${item} ${worseSpan(n)}`, ...(m ? { date: m.r.date, quote: m.quote } : {}) }; };
    const picks = new Map<LinkKind, Cause>();
    const add = (k: LinkKind, c: Cause) => { if (!picks.has(k)) picks.set(k, c); };
    // 같은 카드로 가는 이유가 여러 개면 카드는 한 장, 이유는 같이 적어요 (메모에서 찾은 이유는 근거 글이 하나라 첫 이유만)
    for (const k of asked) { const same = plans.filter((x) => x.kinds.includes(k)).map((x) => x.c); add(k, same[0].quote ? same[0] : { ...same[0], text: same.map((c) => c.text).join(", ") }); }
    const sMem = streak("기억·인지"), sMood = streak("기분·정서");
    if (sMem) add("건강지원 · 치매안심센터", why("기억·인지", sMem.주));
    if (sMood) add("특화", why("기분·정서", sMood.주));
    if (drink) add("특화", { text: "전담복지사 확인이 필요한 기록", date: ymd(drink.날짜), quote: drink.근거 }); // 카드에 "자기방임" 낱말은 안 써요
    const whyOf = (k: LinkKind) => picks.get(k)!;
    const kinds = [...picks.keys()].filter((k) => !(e.rejected ?? []).includes(k) && !(e.links ?? []).some((l) => l.kind === k));
    const special = e.special && kinds.includes("특화");
    const cards = kinds.filter((k) => !(special && k === "특화")).slice(0, 3);
    const extra = cards.length > 0 || Boolean(special); // 이유를 몰라도 2주 나빠짐·술약 카드가 있으면 보여 줘요
    // [장기요양 추천 보기]는 거동·낙상이나 위생·일상생활이 2주 이상 나빠진 분만 (채은 12/14)
    const ltcHits = [streak("거동·낙상"), streak("위생·일상생활")].filter((x) => x !== undefined), ltcOk = ltcHits.length > 0;
    const ltcWhy: Cause = { ...(ltcHits[0] ? why(ltcHits[0].항목, ltcHits[0].주) : {}), text: ltcHits.map((x) => `${x.항목} ${worseSpan(x.주)}`).join(" · ") };
    const askBtn = <div className="lk-ask">이유를 아직 몰라요 → <button className="btn sm pri" onClick={() => { setSideTab("ask"); setReqTopic(mx?.item ?? "식사량"); setReqError(""); setReqOpen(e.id); }}>확인 요청</button></div>;
    let body: ReactNode;
    if (!st) body = <button className="btn sm pri lk-make" onClick={() => { setMade({ ...made, [e.id]: "wait" }); setTimeout(() => setMade((m) => ({ ...m, [e.id]: "done" })), 1600); }}>연계 추천 보기</button>;
    else if (st === "wait") body = <div className="box muted lk-wait">추천을 만드는 중이에요…</div>;
    else if (linking.length) body = <div className="alert"><small>연계 중</small>연계 중인데 다시 나빠졌어요 — 연계 상황을 확인해 보세요</div>;
    else if (!mx && !causeKnown && !extra) body = <div className="box muted">최근 평소와 달라진 기록이 없어요</div>;
    else if (!causeKnown && !extra) body = askBtn;
    else body = (
      <>
        {!causeKnown && askBtn}
        {cards.length > 0 && <div className="lk-cards">{cards.map((k) => linkCard(e, k, whyOf(k)))}</div>}
        {plans.map((x) => x.action ? <div key={x.c.text} className="lk-act"><b>할 일:</b> {x.action} <span className="muted">(이유: {x.c.text} · 전담복지사가 직접 확인하는 일)</span></div>
          : x.none ? <div key={x.c.text} className="box muted">이유 &ldquo;{x.c.text}&rdquo;는 연계로 이어지지 않는 이유예요</div> : null)}
        {special && <details className="lk-line"><summary>특화지원 받는 중 — 정신건강복지센터 연계가 필요한지 특화지원 담당과 함께 살펴보세요 ▸ 더 보기</summary>{(INST[guOf(e)]?.특화 ?? []).map((o) => <p key={o.name}>{o.name} · {o.tel}</p>)}</details>}
      </>
    );
    // 맨 아래 초록색 "✓ 선택한 연계" 줄 = Agent 03 후속 업무 등록. 류정식 어르신만 → 모든 어르신 (채은 요청 · 혜림 12/16)
    const done = [...(e.links ?? []).map((l) => ({ k: l.kind, t: l.state === "이미" ? "이미 받고 계심" : `채택함 ${l.date}${l.org ? ` · ${l.org}` : ""}` })), ...(e.rejected ?? []).map((k) => ({ k, t: "거절함" }))];
    const undo = (k: string) => run(() => api.saveLinks(e.id, (e.links ?? []).filter((l) => l.kind !== k), (e.rejected ?? []).filter((x) => x !== k), `연계 되돌림 · ${k}`));
    const pickedRows = done.length > 0 && <div className="lk-done">{(e.links ?? []).filter((l) => l.state === "진행").map((l) => (
      <div key={l.kind} className="lk-picked"><small>✓ 선택한 연계</small><b>{l.org ?? l.kind}</b><span>{l.kind} · {l.date} 선택 · 어르신 동의 후 의뢰해요</span><button className="link" onClick={() => undo(l.kind)}>되돌리기</button></div>))}
      {done.filter((d) => !(e.links ?? []).some((l) => l.kind === d.k && l.state === "진행")).map((d) => <p key={d.k}><b>{d.t.startsWith("거절") ? "✕" : "✓"}</b>{d.k} · {d.t.replace("거절함", "제외함")}<button className="link" onClick={() => undo(d.k)}>되돌리기</button></p>)}</div>;
    const programs = st === "done" && <LinkPrograms key={e.id} e={e} kinds={[...picks.keys()].filter((k) => !(e.rejected ?? []).includes(k))} ltc={ltcOk} />;
    // 아우리가 말을 걸며 도와주는 말풍선 (혜림 12/16). 추천 근거와 [맞는지 확인 요청]도 여기에 모아요
    const toAsk = () => { setSideTab("ask"); setReqTopic(mx?.item ?? "식사량"); setReqError(""); };
    const live = (e.links ?? []).filter((l) => l.state === "진행"), whys = causeKnown ? causes.map((c) => c.text) : cards.map((k) => whyOf(k).text);
    const say = st === "wait" ? "어르신 기록을 읽고 있어요. 잠깐만 기다려 주세요"
      : !st ? "제가 어르신 기록을 읽고 맞는 곳을 찾아볼까요?"
      : linking.length ? "연계 중인데 다시 나빠진 기록이 있어요. 기관에 한번 확인해 주세요"
      : cards.length ? `기록을 읽고 맞을 만한 곳을 ${cards.length}가지 골랐어요. 같이 살펴봐요`
      : live.length ? `${live.map((l) => l.org ?? l.kind).join(", ")} 연계를 등록했어요. 어르신 동의를 받고 의뢰해 주세요`
      : "지금은 추천할 기관이 없어요. 아래 지원 사업을 같이 살펴봐요";
    const auri = <div className="au"><Auri className="au-bot" /><div className="au-say" aria-live="polite"><b>{say}</b>
      {st === "done" && whys.length > 0 && <p><span>근거</span> {whys.join(" · ")}{causeKnown && causes[0]?.date && ` · ${causes[0].date}`} <small>{answered ? "생활지원사 답" : "AI가 메모에서 찾음 · 임시"}</small>{!answered && <button className="link" onClick={toAsk}>맞는지 확인 요청 ›</button>}</p>}</div></div>;
    if (isTry(e)) {
      return (
        <div className="frec lite">
          {auri}
          {st === "done" && causeKnown && !linking.length ? <>
            {cards.length > 0 && <h4 className="lk2-t">우선 검토할 후보 {cards.length}곳</h4>}
            {cards.length > 0 ? <div className="lk-cards">{cards.map((k) => linkCard(e, k, whyOf(k)))}</div> : !e.links?.length && !e.rejected?.length && <p className="muted lk-none">지금 추천할 연계가 없어요</p>}
            {plans.map((x) => x.action ? <p key={x.c.text} className="lk-act1"><b>할 일</b> {x.action}</p> : null)}
          </> : body}
          {pickedRows}
          {st === "done" && ltcOk && (ltc[e.id] ? <div className="lk-cards"><button className="lk2-row lk2-ltc on" onClick={() => setLtc({ ...ltc, [e.id]: false })}>장기요양 검토하기 <small>접기</small></button>{linkCard(e, "장기요양", ltcWhy)}</div>
            : <button className="lk2-row lk2-ltc" onClick={() => setLtc({ ...ltc, [e.id]: true })}>장기요양 검토하기 <small>자동 추천에는 안 나와요</small></button>)}
          {programs}
          <p className="lk-foot">추천 후보예요 · 어르신 동의 후 의뢰해요 · 같은 동·구 기준</p>
        </div>
      );
    }
    return (
      <div className="frec">
        {auri}
        {e.social && <div className="lk-usual"><b>평소:</b> {e.social} <span className="muted">(상담지 사회참여)</span></div>}
        {body}
        {pickedRows}
        {st === "done" && ltcOk && (ltc[e.id]
          ? <div className="lk-cards">{linkCard(e, "장기요양", ltcWhy)}</div>
          : <button className="link lk-ltc" onClick={() => setLtc({ ...ltc, [e.id]: true })}>장기요양 추천 보기 (자동 추천에는 안 나와요)</button>)}
        {programs}
        <p className="lk-foot">추천 후보예요 · 어르신 동의 후 의뢰해요 · 같은 동·구 기준</p>
        {DEMO && causeKnown && <details className="lk-demo"><summary>시연용 · 다른 이유로 바꿔 보기</summary><div className="chips">{DEMO_ANSWERS.filter((a) => a !== "모르겠어요").map((a) => <button key={a} className="chip sm" onClick={() => run(() => api.answerRequest(e.id, "식사량", a))}>{a}</button>)}</div></details>}
      </div>
    );
  };

  const modalEm = db.emergencies.find((x) => x.id === modal && x.form13);
  const selected = sel ? db.elders.find((x) => x.id === sel) : null;
  const reqs = Object.values(db.requests);
  const openEms = sortEmergencies(db.emergencies.filter((x) => !x.status), daysSince), doneEms = db.emergencies.filter((x) => x.status);
  const waiting = db.noContact.filter((n) => n.tries.length >= 2 && !n.done && svcOf(byId(n.elderId)) === "서비스중").length;
  // 사례 일정을 기한으로 나눠요: 지남 / 이번 주 (일요일까지) / 다음 주 / 그 뒤. 맨 위 숫자와 사례 일정 화면이 같은 나눔을 써요 (채은 12/14)
  const left = (d: string) => -daysSince(d), toSun = left(sunday);
  const moves = groupCandidates(db.elders); // 돌봄군 전환 후보 전체. 정한 뒤에 새로 나빠진 문항이 생기면 다시 물어봐요
  const movedOf = (id: string) => { const ck = db.alertChecks?.[`돌봄군 전환|${id}`], g = moves.find((x) => x.elderId === id); return ck && g && !lt(ck.date, g.date) ? ck : null; };
  const onRec = rec?.tab === tab ? rec : null, nextCases = [...cases, ...plan.filter((x) => x.far === "next")];
  const caseCols = [
    { k: "late" as const, name: "기한 지남", hint: "먼저 챙겨요", rows: cases.filter((c) => c.overdue) },
    { k: "week" as const, name: "이번 주", hint: `${sunday}(일)까지`, rows: cases.filter((c) => !c.overdue && left(c.date) <= toSun) },
    { k: "next" as const, name: "다음 주", hint: `${addDays(sunday, 1)}~${addDays(sunday, 7)}`, rows: cases.filter((c) => !c.overdue && left(c.date) > toSun && left(c.date) <= toSun + 7) },
    { k: "later" as const, name: "그 뒤", hint: `${addDays(sunday, 8)}부터`, rows: cases.filter((c) => !c.overdue && left(c.date) > toSun + 7) },
  ];
  const openOf = (k: string) => caseCols.find((x) => x.k === k)!.rows.filter((c) => c.overdue || !checkedOf(c));
  // 오늘 챙길 것: 맨 위 날짜 줄 오른쪽. 무엇이 몇 건인지만 크게 (채은 12/14). 누르면 그 자리로 가요
  const go = (k: Tab) => { setTab(k); setBack(null); setRec(null); setBackRec(null); setLinkOf(null); };
  // 비서 3 연계 추천: 오늘 상세나 어르신 기록 옆에 나란히 (채은 12/15 "어르신 정보랑 쌍으로 봐야")
  // 류정식 시험 (채은 12/15 "타고타고 열리는 게 문제"): 오늘 화면에서 [목록 | 어르신 | 할 일] 세 칸, 할 일 칸은 늘 열림
  const triToday = !onRec && tab === "today" && sel === TRY_ID;
  const a3Today = Boolean(linkOf && !onRec && tab === "today" && linkOf === sel), a3Rec = Boolean(linkOf && onRec && linkOf === onRec.id);
  // [연계 추천]을 열면 칸을 나누지 않고 한 페이지로: 아우리 추천 → 지원 사업. 기록은 [오늘 확인할 점]·[기록]에서 봐요 (혜림 12/16)
  const linkTabs = (le: Elder) => (
    <div className="sd-tabs" role="tablist">{([["link", "연계 추천"], ["ask", "확인 요청"], ["next", "상담 준비"]] as const).map(([v, n]) => <button key={v} role="tab" aria-selected={sideTab === v} className={sideTab === v ? "on" : ""} onClick={() => openSide(le, v)}>{n}{v === "link" && <i className="a3-tag">비서 3</i>}</button>)}</div>
  );
  const linkPage = (le: Elder) => {
    return (
      <div className="one">
        <div className="one-h">{linkTabs(le)}<button className="ghost" onClick={() => setLinkOf(null)}>닫기 ✕</button></div>
        {sideTab !== "link" ? <div className="one-w">{workBody(le, sideTab)}</div> : le.records.length > 0 ? recommend(le) : <div className="box muted">기록이 쌓이면 연계 추천을 보여 줘요</div>}
      </div>
    );
  };
  const a3Side = (le: Elder) => {
    const k = sideTab;
    return (
      <aside className="panel a3-side try" aria-label={`${nameOf(le.id)} 할 일`}>
        {/* [연계 추천]이 맨 왼쪽 (혜림 12/16) */}
        <div className="a3-h">{linkTabs(le)}
          <button className="ghost" onClick={() => setLinkOf(null)}>닫기 ✕</button></div>
        <div className="a3-b">{k === "link" ? (le.records.length ? recommend(le) : <div className="box muted">기록이 쌓이면 연계 추천을 보여 줘요</div>) : workBody(le, k)}</div>
      </aside>
    );
  };
  // 어르신 기록 (기록 화면 · 류정식 시험은 오늘 상세 [기록] 탭 안에도)
  const recEl = (e: Elder, kind: string | null, backName: string, embed = false) => {
    const mxRec = active.find((x) => x.elderId === e.id), mine = nextCases.filter((x) => x.elderId === e.id), off = svcOf(e) !== "서비스중";
        const c = (kind ? mine.find((x) => x.kind === kind) : (off && mine.find((x) => x.kind === "서비스 중지 만료")) || [...mine].sort((a, b) => a.iso.localeCompare(b.iso))[0]) ?? null;
        const marks: [string, string][] = [...(db.emergencies.some((x) => x.elderId === e.id && !x.status) ? [["긴급", "em"] as [string, string]] : []), ...(active.some((x) => x.elderId === e.id) ? [[isTry(e) && shownRank[e.id] ? `오늘의 목록 ${shownRank[e.id]}위` : "오늘의 목록", "li"] as [string, string]] : []), ...(e.group === "중점" ? [["중점", ""] as [string, string]] : []), ...(off ? [[svcOf(e), "st"] as [string, string]] : [])];
    return <CaseRecord key={e.id + (embed ? recFocus ?? "" : "")} e={e} focus={embed ? recFocus ?? undefined : undefined} c={c} kindName={CASE_KINDS.find((k) => k[0] === c?.kind)?.[1] ?? ""} checked={Boolean(c && !c.overdue && checkedOf(c))}
            onCheck={async (on) => { if (c) await run(() => api.checkAlert(c.elderId, c.kind, on ? "확인" : null)); }} onBack={() => { setCaseDraft(null); setRec(null); setLinkOf(null); }} onDraft={() => setCaseDraft(e.id)}
            move={moves.find((g) => g.elderId === e.id) ?? null} moved={movedOf(e.id)} onMove={(k) => run(() => api.checkAlert(e.id, "돌봄군 전환", k))}
            backName={backName}
            listWhy={mxRec && !isTry(e) && <div className="cr-td"><p><mark>오늘의 목록 {shownRank[e.id] ?? mxRec.rank}위</mark><button onClick={() => choose(e.id)}>오늘의 목록에서 보기 ›</button></p>{whyRow(e, mxRec)}</div>} marks={marks} note={headNote(e, mxRec)}
            acts={<>{linkOf !== e.id && <button className="zoom-btn" onClick={() => { setSideTab("link"); setLinkOf(e.id); }}>연계 추천<i className="ai-mini">AI</i></button>}{isTry(e) ? headActs(e, mxRec) : moreMenu(e, mxRec)}</>}
            tabs={isTry(e) && <div className="mid-tabs" role="tablist"><button role="tab" aria-selected={false} onClick={() => choose(e.id)}>오늘 확인할 점</button><button role="tab" aria-selected={linkOf !== e.id} className={linkOf !== e.id ? "on" : ""} onClick={() => setLinkOf(null)}>기록</button></div>} embed={embed} instead={!embed && linkOf === e.id ? linkPage(e) : undefined} onLinkNow={() => { setSideTab("link"); setLinkOf(e.id); }} />;
  };
  const goCase = (k: "late" | "week" | "next") => { go("cases"); setCalMonth(null); setCasePick({ col: k }); setCaseDraft(null); };
  const lateRows = openOf("late"), answered = Object.keys(db.answers ?? {});
  const todo = (
    <div className="brf-t" role="group" aria-label="오늘 챙길 것">
      {/* 순서는 혜림 12/15: 오늘의 목록 확인(진행 막대) → 관리 어르신 → 기한 지난 일정 → 확인 요청에 온 답. 채은 12/15: 이번 주·다음 주 일정은 사례 일정에 있어서 뺌 */}
      <button className="prog" onClick={() => { go("today"); setListOpen(true); scrollTo("todaylist"); }} title="[확인함]·[이번 주 제외]를 누른 분 / 오늘의 목록 전체">
        <span>오늘의 목록 확인</span><b>{done.length}<i> / {inList.length}명</i></b>
        <u aria-hidden="true"><s style={{ width: `${inList.length ? Math.round((done.length / inList.length) * 100) : 0}%` }} /></u></button>
      <button onClick={() => go("town")}><span>관리 어르신</span><b>{db.elders.length}<i>명</i></b></button>
      {waiting > 0 && <button className="late" onClick={() => { go("today"); scrollTo("todaylist"); }}><span>연락 안 되는 분</span><b>{waiting}<i>명</i></b></button>}
      <button className={lateRows.length ? "late" : "zero"} onClick={() => goCase("late")}><span>기한 지난 일정</span><b>{lateRows.length}<i>건</i></b></button>
      <button className={answered.length ? "" : "zero"} onClick={() => go("req")}><span>확인 요청에 온 답</span><b>{answered.length}<i>건</i></b></button>
    </div>
  );
  return shell(
    <>
      <div className="activity-notices" aria-live="polite" aria-relevant="additions">
        {notices.map((entry) => <button key={entry.id} className={`activity-notice w${entry.who}`} title={entry.text} onClick={() => openActivity(entry)}>
          <b>{WHO[entry.who][1]}</b><span>{entry.text}</span><span aria-hidden="true">›</span>
        </button>)}
      </div>

      {!onRec && tab === "today" && (
        <>

        {/* 긴급: 오늘의 목록 바로 위에 늘 있어요. 연한 빨강 · 처리할 것이 있으면 테두리와 제목이 진해져요 (채은 12/14). 처리는 [긴급] 메뉴에서 해요 */}
        <section aria-label="긴급" id="em" className={`emz ${openEms.length ? "hot" : ""}`}>
          {/* 채은 12/14 "긴급이 차지하는게 너무 크다" → 한 줄: 몇 건 · 누구 · 남은 기한. 내용과 처리는 긴급 화면에서 */}
          <div className="emz-h">
            <span className="emz-ic"><IconWarn /></span>
            <div className="emz-t" title="시스템은 신고·보고를 대신하지 않습니다"><b>{openEms.length ? `긴급 ${openEms.length}건` : "처리할 긴급이 없어요"}</b>{!openEms.length && <span>시스템은 신고·보고를 대신하지 않습니다</span>}</div>
            {openEms.length > 0 && <div className="emz-l">{openEms.slice(0, 2).map((x) => {
              const left = -daysSince(addDays(x.at.split(" ")[0], 1)); // 먼저 오는 기한 = 유선 보고 (1일)
              return <button key={x.id} id={`activity-em-${x.elderId}`} className="emz-c" title={x.text} onClick={() => setTab("em")}><b>{nameOf(x.elderId)}</b><span>{x.type}</span><em>유선 보고 {left < 0 ? `${-left}일 지남` : left === 0 ? "오늘까지" : `${left}일 남음`}</em></button>;
            })}{openEms.length > 2 && <button className="emz-c" onClick={() => setTab("em")}><span>외 {openEms.length - 2}건 · {countTypes(openEms.slice(2))}</span></button>}</div>}
            <div className="emz-b">
              <button className={openEms.length ? "go" : ""} onClick={() => setTab("em")}>{openEms.length ? "처리하기" : `처리한 긴급 ${doneEms.length}건`}</button>
              <button onClick={() => setReg({ elderId: null, from: null })} title="전화로 먼저 보고받은 긴급을 직접 카드로 만들어요">+ 긴급 직접 등록</button>
            </div>
          </div>
        </section>

        <div className={`wb ${listOpen && !a3Today ? "" : "shut"} ${triToday ? "tri" : ""}`}>
          {/* 왼쪽: 오늘의 목록 8명 */}
          {listOpen && !a3Today ? (
          <div className="panel wb-list" id="todaylist">
            <div className="wl-h"><h3>오늘의 목록 <small>{active.length}명</small></h3><button className="wl-fold" onClick={() => { setListOpen(false); }} aria-label="오늘의 목록 접기" title="접기">‹</button>{highlights.at(-1) ? <span className="wl-live" role="status">{highlights.at(-1)!.elderId ? `${nameOf(highlights.at(-1)!.elderId!)}의 ` : ""}새 기록 반영 중</span> : <span className="muted">{db.builtAt} 기준</span>}</div>
              <div className={`wl-rows ${more ? "more" : ""}`}>
                {db.noContact.filter((n) => n.tries.length >= 2 && !n.done && svcOf(byId(n.elderId)) === "서비스중").map(ncRow)}
                {active.length ? (more ? active : active.slice(0, TOP_N)).map((x, i) => <div key={x.elderId} className="li-wrap" style={{ ["--i" as string]: i + 1 }}>{liRow(x, i + 1)}</div>) : <div className="box muted">{db.today.length ? "모두 확인했어요" : `평소와 달라진 기록이 있는 분이 없어요 (${(db.builtAt.split(" ")[1] ?? "").replace(":", "시 ")}분 기준)`}</div>}
                {more && done.map((x) => liRow(x))}
              </div>
              {longs.length > 0 && <p className="wl-long"><b>오래 이어진 분:</b>{longs.map((x) => <span key={x.id}><button className="link" onClick={() => choose(x.id)}>{nameOf(x.id)}</button> {x.items.join(", ")} ({LONG.weeks}주 연속)</span>)}</p>}
              {(active.length > TOP_N || done.length > 0) && <button className="more-btn" onClick={() => setMore(!more)}>{more ? "▲ 위 8명만 보기" : `▼ 더 보기${active.length > TOP_N ? ` (${active.length - TOP_N}명 더)` : ""}${done.length ? ` · 확인함·제외 ${done.length}명` : ""}`}</button>}
          </div>
          ) : <button className="panel wb-shut" onClick={() => { setListOpen(true); setLinkOf(null); }} aria-label="오늘의 목록 펼치기"><span aria-hidden="true">›</span><b>오늘의 목록 {active.length}</b></button>}

          {/* 오른쪽: 고른 어르신 */}
          {selected ? detail(selected) : <div className="panel det muted">왼쪽에서 어르신을 골라 주세요</div>}
        </div>

        </>
      )}

      {!onRec && tab === "em" && (
        <div className="panel board-one pg pg-em"><div className="ph"><h3>처리할 긴급 <b className={openEms.length ? "hot" : ""}>{openEms.length}건</b></h3><span className="muted">시스템은 신고·보고를 대신하지 않습니다</span><button className="reg-btn" onClick={() => setReg({ elderId: null, from: null })}>+ 긴급 직접 등록</button></div>
          {openEms.length ? openEms.map(emCard) : <div className="emx-none">✓ 처리할 긴급이 없어요</div>}
          {doneEms.length > 0 && <><h4>처리한 긴급 {doneEms.length}건</h4><div className="emd-l">{doneEms.map(emDone)}</div></>}
          <details className="pg-more"><summary>긴급 종류 11가지</summary><p>{EMERGENCY_KINDS}</p></details>
        </div>
      )}

      {!onRec && tab === "req" && (
        <div className="panel board-one pg"><div className="ph"><h3>확인 요청</h3><span className="muted">생활지원사에게 물어본 것 · 새 요청은 어르신 상세의 [확인 요청]에서 보내요</span></div>
          <h4>답을 기다리는 요청 {reqs.length}건</h4>
          {reqs.length ? reqs.map((q) => <button key={q.elderId + q.topic} className="fp-r" onClick={() => { choose(q.elderId); goWork(byId(q.elderId), "ask"); }}><span className="dt">{q.date}</span><b>{nameOf(q.elderId)}</b><span>{q.topic}{q.note && ` · "${q.note}"`}</span><small>생활지원사 {byId(q.elderId).worker}</small></button>) : <div className="box muted">기다리는 답이 없어요</div>}
          <h4>온 답 {Object.keys(db.answers ?? {}).length}건</h4>
          {Object.entries(db.answers ?? {}).length ? Object.entries(db.answers ?? {}).map(([k, a]) => { const [id, topic] = k.split("|"); return <button key={k} className="fp-r" onClick={() => { choose(id); goWork(byId(id), "ask"); }}><span className="dt">{a.date}</span><b>{nameOf(id)}</b><span>{topic} · &ldquo;{a.text}&rdquo;</span><small>생활지원사 {byId(id).worker}</small></button>; }) : <div className="box muted">아직 온 답이 없어요</div>}
        </div>
      )}

      {!onRec && tab === "news" && (
        <PauseBoard news={news} elder={byId} choose={openRec} emText={(id) => db.emergencies.find((x) => x.id === id)?.text} onLink={(id) => { choose(id); setLinkOf(id); setSideTab("link"); }}
          resume={resumeOpen} setResume={setResumeOpen} onResume={async (id, after) => { if (await run(() => api.resumeService(id, after))) setResumeOpen(null); }} />
      )}

      {!onRec && tab === "town" && (
        <AllElders elders={db.elders} emergencies={db.emergencies} today={active} moveIds={moves.filter((g) => !movedOf(g.elderId)).map((g) => g.elderId)}
          nextOf={(id) => nextCases.filter((c) => c.elderId === id).sort((a, b) => a.iso.localeCompare(b.iso))[0]} view={allView} setView={setAllView} dong={townRoom} onDong={setTownRoom} onChoose={openRec} />
      )}

      {onRec && (() => {
        const e = byId(onRec.id);
        return <div className="rec-wrap">
          {recEl(e, onRec.kind, NAV.find(([k]) => k === onRec.tab)?.[1] ?? "앞 화면")}
          {caseDraft && <DraftModal name={nameOf(caseDraft)} onClose={() => setCaseDraft(null)}>{draft(byId(caseDraft))}</DraftModal>}
        </div>; })()}

      {/* 업무일지: 어르신 한 분의 한 달 치 서식 제10호, 보기만 (은혜 조각 12/15) */}
      {!onRec && tab === "links" && <LinkBoard elders={db.elders} onRecord={(id) => openRec(id)} onLink={(id) => { openRec(id); setSideTab("link"); setLinkOf(id); }} onToday={() => go("today")} />}

      {!onRec && tab === "logs" && <ServiceLogDesk elders={db.elders} todayIso={DEMO_TODAY.iso} />}

      {!onRec && tab === "cases" && (
        <CaseBoard cols={caseCols} plan={plan} setPick={setCasePick}
          month={calMonth} setMonth={(m) => { setCalMonth(m); setCasePick(null); }}
          pick={casePick ?? { col: caseCols.find((c) => openOf(c.k).length)?.k ?? null }}
          checkedOf={checkedOf} onCheck={(c, on) => run(() => api.checkAlert(c.elderId, c.kind, on ? "확인" : null))}
          elder={byId} choose={(id, c) => openRec(id, c?.kind ?? null)} demo={DEMO} untested={untested(db.elders)} changes={db.usualChanges ?? []}
          candidates={moves.filter((g) => !movedOf(g.elderId))} decided={moves.filter((g) => movedOf(g.elderId)?.kind === "확인").map((g) => g.elderId)}
          onCandidate={(id, k) => run(() => api.checkAlert(id, "돌봄군 전환", k))}
          draftId={caseDraft} setDraftId={setCaseDraft} draft={draft} />
      )}

      {alertEm && (() => {
        const x = db.emergencies.find((z) => z.id === alertEm); if (!x) return null;
        return (
          <div className="em-alert-back" onClick={() => setAlertEm(null)}>
            <div className="em-alert" role="alertdialog" aria-label={`방금 들어온 긴급 ${x.type}`} onClick={(ev) => ev.stopPropagation()}>
              <div className="ea-who">
                <Image className="pf" src={avatarOf(x.elderId)} alt="" width={104} height={104} unoptimized />
                <h2>{nameOf(x.elderId)}</h2>
              </div>
              <dl className="ea-details">
                <div className="ea-reason">
                  <dt>사유</dt>
                  <dd><b>{x.type}</b><p>{x.text}</p></dd>
                </div>
                <div><dt>시간</dt><dd>{x.at}</dd></div>
                <div><dt>담당 생활지원사</dt><dd>{byId(x.elderId).worker}</dd></div>
              </dl>
              <div className="ea-acts"><button className="btn sm" onClick={() => setAlertEm(null)}>나중에</button>
                <button className="btn sm pri" onClick={() => { setAlertEm(null); choose(x.elderId); setTab("em"); scrollTo(`activity-em-${x.elderId}`); }}>지금 확인하기</button></div>
            </div>
          </div>
        );
      })()}

      {reg && (
        <EmergencyRegister elders={db.elders} elderId={reg.elderId} from={reg.from} onClose={() => setReg(null)}
          onSave={async (input) => { if (await run(() => api.registerEmergency(input))) { setReg(null); choose(input.elderId); setTab("em"); } }} />
      )}

      {/* 저장 실패 안내: 어느 칸에서 눌렀든, 창이 열려 있어도 맨 위에 보여요. 쓴 글은 그 칸에 그대로 있어요 (12/16) */}
      {saveFail && <div className="save-fail srmsg" role="alert">
        <span>{saveFail === "fail" ? <><b>저장하지 못했어요. 다시 눌러 주세요.</b> 쓴 내용은 그대로 있어요.</> : <><b>저장은 됐어요.</b> 새 내용을 불러오지 못해서 화면은 아직 그대로예요.</>}</span>
        {saveFail === "stale" && <button className="link" onClick={() => { setSaveFail(""); load(); }}>다시 불러오기</button>}
        <button className="link" onClick={() => setSaveFail("")}>닫기</button></div>}
      {/* [확인하기]: 오른쪽에서 왼쪽으로 펼쳐지고 나머지는 어두워져요 (혜림 12/16) */}
      {askOpen && (
        <div className="modal-bg slide" onClick={(ev) => { if (ev.target === ev.currentTarget && !sending) setAskOpen(null); }} onKeyDown={(ev) => { if (ev.key === "Escape" && !sending) setAskOpen(null); }}>
          <div className="modal a3" role="dialog" aria-modal="true" aria-label="확인 요청"><aside className="panel a3-side try">
            <div className="a3-h"><div><b>확인 요청</b><span className="muted">{nameOf(askOpen)} · 생활지원사 {byId(askOpen).worker}</span></div><button className="ghost" autoFocus onClick={() => setAskOpen(null)}>닫기 ✕</button></div>
            <div className="a3-b">{workBody(byId(askOpen), "ask")}</div></aside></div>
        </div>
      )}
      {sending && <div className="au-load" role="status"><div><Auri className="au-load-bot" /><b>생활지원사님에게 요청 중입니다</b><span aria-hidden="true"><i /><i /><i /></span></div></div>}

      {/* 오늘 상세·어르신 기록 옆에 못 붙는 경우만 덮는 창 */}
      {linkOf && !a3Today && !a3Rec && (
        <div className="modal-bg" onClick={(ev) => { if (ev.target === ev.currentTarget) setLinkOf(null); }}>
          <div className="modal a3" role="dialog" aria-modal="true" aria-label="비서 3 연계 추천">{a3Side(byId(linkOf))}</div>
        </div>
      )}
      {modalEm && (
        <Form13Drawer em={modalEm} onClose={() => setModal(null)}
          onSave={async (form, checked) => { const ok = await run(() => api.saveForm13(modalEm.id, form, checked)); if (ok && checked) setModal(null); return ok; }} />
      )}
    </>,
    todo,
  );
}
