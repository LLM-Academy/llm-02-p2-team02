"use client";
// 생활지원사 화면 (휴대폰)
// 담당 어르신 목록 → (방문 전 알림) 방식(방문/전화) + [만났어요]/[못 만났어요] → 메모 → (되묻기가 있을 때) 이유 묻기 여러 개 한 화면 → (필요하면) 한마디 더 → 저장 전 확인(긴급 직접 고르기) → 기록 보기
// 결과 모양: 신은혜 「API 결과 JSON 예시.md」 (12/14 받은 판: 되묻기 목록·같나요, 직접_표시, 제13호 칸 뺌) → lib/memoTypes.ts
// 혜림 답 (12/11): 확인 후 저장 / 식사량·상태 값과 업무일지만 고침 / 제10호 서비스명·시간은 AI가 메모에서 채우고 화면에서 고침 (12/14 은혜 확정 · 부를 주소는 재훈 확인 중이라 아직 빈자리) · 제13호 4칸은 12/14 뺌 (전담복지사 화면에서 채워요)
// 진짜 연결 (12/11): .env.local 에 NEXT_PUBLIC_CAREGIVER_LIVE=true → 재훈 음성 에이전트 (녹음→Deepgram, 태그→제미나이, 저장→D1/records). lib/memoApi.ts
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import "../screens.css";
import "./caregiver.css";
import ServiceLogBook, { type FreshLog } from "./ServiceLogBook";
import * as api from "@/lib/api";
import * as memoApi from "@/lib/memoApi";
import { DEMO_TODAY, avatarOf, lastRecord, lowStreak, usualMeal, usualMealText } from "@/lib/mock";
import { 예시메모 } from "@/lib/mockMemo";
import { 못만남_보기, 직접_고를_긴급 } from "@/lib/memoTypes";
import type { CheckRequest, Elder } from "@/lib/types";
import type { 기록, 끼니값, 되묻기, 방식, 상태값, 상태항목, 양값, 체크, 긴급종류 } from "@/lib/memoTypes";
import { useRecorder, type OnText } from "@/lib/useRecorder";
import { useSpeech } from "@/lib/useSpeech";
import { reasonButtons, urgentRow } from "@/lib/voiceLink";
import { IconBack, IconCheck, IconGo, IconMic, IconPencil, IconWarn, IconWhy } from "@/components/icons";

type Screen = "home" | "list" | "elders" | "logs" | "record" | "loading" | "ask" | "more" | "confirm" | "log" | "complete" | "history"; // home·elders·logs·log: 혜림 12/14
// hints: 메모에 위험한 낱말이 있어 사람에게 물어볼 긴급 종류 / notUrgent: 사람이 "아니에요"라고 한 것 / issues: AI 답에서 뺀 것
type Draft = { rec: 기록; ask: 되묻기[] | null; log: string; fields: memoApi.제공칸; hints: string[]; notUrgent: string[]; issues: string[]; hintFrom: Record<string, string> }; // hintFrom: 그 낱말이 나온 말 (없으면 메모)
type Saved = { em: boolean; where?: "DB" | "파일" | "데모"; unsaved?: string[]; missed?: string; again?: string; memoOnly?: boolean; urgent?: string[]; id?: string; kept?: string }; // id: 기록번호 · kept: 마지막으로 저장한 제공지 값 (고쳤는지 비교)
/** 제공지 시간 칸: 숫자만 받아 "1030" → "10:30" */
const hm = (v: string) => { const d = v.replace(/\D/g, "").slice(0, 4); if (d.length === 3 && +d.slice(0, 2) > 23) return `0${d[0]}:${d.slice(1)}`; return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d; }; // "930" → "09:30"
const isHm = (t: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
const toMin = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3);
const nowHm = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
const timeOf = (f: memoApi.제공칸, k: string) => { const v = f[k]?.값; return typeof v === "string" ? v : ""; };
/** 시작·종료시간이 둘 다 있으면 소요시간 칸도 같이 채워요 (저장할 때 DB "소요분"에 들어가요 · 재훈 12/15 부탁). 하나라도 없거나 종료가 더 이르면 소요시간을 비워요 */
const withMins = (f: memoApi.제공칸): memoApi.제공칸 => {
  const s = timeOf(f, "시작시간"), e = timeOf(f, "종료시간"), rest = { ...f };
  delete rest.소요시간;
  return isHm(s) && isHm(e) && toMin(e) > toMin(s) ? { ...rest, 소요시간: { 값: `${toMin(e) - toMin(s)}분` } } : rest;
};
const keptOf = (f: memoApi.제공칸, log: string) => JSON.stringify([timeOf(f, "시작시간"), timeOf(f, "종료시간"), log.trim()]);
const PROG = ["메모", "이유 묻기", "저장", "업무일지 확인"]; // 혜림 12/14: 저장 뒤 업무일지 확인 단계를 따로 둬요
const 모름 = "모르겠어요";
/** 이유 묻기 한 줄의 답: same = "같나요" 줄에서 [네]/[아니에요], picks = 고른 버튼, direct·text = 직접 말하기 */
type Ans = { same?: boolean; picks: string[]; direct: boolean; text: string };
const 빈답: Ans = { picks: [], direct: false, text: "" };
const plus1h = () => { const d = new Date(Date.now() + 3600_000); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`; };
const LIVE = memoApi.LIVE;
const MAX_TALK = LIVE ? "1:30" : "0:30"; // 한 번에 말할 수 있는 시간 (lib/useRecorder.ts LIMIT)
/** 쓰던 메모 (C4): 새로고침·뒤로 가기에도 안 사라지게 어르신별로 잠깐 둬요. 이 창을 닫거나 로그아웃하면 지워져요 */
const DRAFT = "auri-memo:";
const draftOf = (id: string, iso: string) => { try { return sessionStorage.getItem(`${DRAFT}${iso}:${id}`) ?? ""; } catch { return ""; } };
const keepDraft = (id: string, iso: string, text: string) => { try { if (text.trim()) sessionStorage.setItem(`${DRAFT}${iso}:${id}`, text); else sessionStorage.removeItem(`${DRAFT}${iso}:${id}`); } catch { /* 저장이 막혀 있으면 이 화면에서만 남아요 */ } };
/** 시연에서 로그인한 생활지원사 (가상). 해나 달서구 더미데이터는 생활지원사 1명이 어르신 15명을 맡아요 */
const DEMO_WORKER = "W-01";
/** 메인 페이지 인사에 쓰는 생활지원사 이름 (가상 인물, 혜림 12/14) */
const WORKER_NAME = "김지원";
/** 화면에 쓰는 어르신 이름: 가명이 있으면 "배끝분 어르신", 없으면 "가상 어르신 E-001" */
const label = (x: Elder) => (x.name ? `${x.name} 어르신` : `가상 어르신 ${x.id}`);
/** 오늘: 진짜 연결이면 실제 날짜, 시연이면 가상 날짜 (12/11) */
const getToday = () => {
  if (!LIVE) return DEMO_TODAY;
  const d = new Date(), iso = memoApi.todayIso();
  return { iso, md: memoApi.md(iso), label: `${d.getMonth() + 1}월 ${d.getDate()}일 (${"일월화수목금토"[d.getDay()]})` };
};

/** 새로고침하기 전에 적어 둔 "다시 연락" 시각. 서버에서 그릴 때는 비어 있고, 목록이 뜨기 전에는 화면에 안 나와요 */
function readAgain(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try { return JSON.parse(sessionStorage.getItem(`again:${getToday().iso}`) ?? "{}"); } catch { return {}; }
}

export default function CaregiverApp() {
  const [elders, setElders] = useState<Elder[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [scr, setScr] = useState<Screen>("home"); // 혜림 12/14: 메인 페이지부터
  const completionCheck = useRef<HTMLSpanElement>(null);
  const [histBack, setHistBack] = useState<Screen>("list"); // 어르신 페이지에서 뒤로 가면 돌아갈 곳
  const [calMonth, setCalMonth] = useState<number | null>(null); // 어르신 페이지 달력: 보는 달 (0~11, 없으면 오늘 달)
  const [calPick, setCalPick] = useState<string | null>(null); // 달력에서 고른 날 "12/8" (없으면 마지막 기록일)
  const [logs, setLogs] = useState<FreshLog[]>([]); // 이번에 저장한 업무일지 (예시 모드의 한 달 표가 오늘 줄을 채울 때 써요 · 새로고침하면 사라져요)
  const [who, setWho] = useState<string | null>(null);
  const [way, setWay] = useState<방식 | null>(null);
  // 전화는 "만난" 게 아니라서 버튼 말을 바꿔요 (혜림 12/14): 방문 [만났어요]/[못 만났어요] · 전화 [통화했어요]/[통화 못 했어요]
  const metWord = way === "전화" ? ["통화했어요", "통화 못 했어요"] : ["만났어요", "못 만났어요"];
  const [memo, setMemo] = useState("");
  const [restored, setRestored] = useState(false); // 쓰던 메모를 다시 불러왔나
  const tagTurn = useRef(0); // 정리를 기다리다 메모로 돌아가면, 늦게 온 AI 답은 쓰지 않아요
  const [reqUrgent, setReqUrgent] = useState<{ id: string; words: string[] } | null>(null); // 답 보내기에 쓴 긴급 낱말
  const [met, setMet] = useState<boolean | null>(null); // 첫 화면: [만났어요] true / [못 만났어요] false (12/11 은혜 결정)
  const [missedPick, setMissedPick] = useState("");
  const [fail, setFail] = useState<{ 종류: string; 안내: string } | null>(null);
  const [res, setRes] = useState<Draft | null>(null);
  const [ans, setAns] = useState<Record<string, Ans>>({}); // 이유 묻기: 항목마다 답
  const [moreQ, setMoreQ] = useState<{ 항목: string; b: string; q: string }[]>([]);
  const [moreText, setMoreText] = useState("");
  const [spoken, setSpoken] = useState<string[]>([]); // 직접 말한 내용 (긴급 낱말 확인용)
  const [saved, setSaved] = useState<Saved | null>(null);
  const [againAt, setAgainAt] = useState<Record<string, string>>(readAgain);
  const [saidYes, setSaidYes] = useState<string[]>([]); // 긴급 확인에 "네"라고 답한 종류 (잘못 눌렀을 때 되돌려요)
  const mealBad = useRef<기록["변화한점"]>([]); // 식사량을 고쳐서 뺀 "식사량 나빠짐" 줄 (다시 고치면 되살려요)
  const [busy, setBusy] = useState(false);
  // 전담복지사 확인 요청 (12/14 혜림 결정: 생활지원사 화면에서 받고 답해요 · 지금은 예시 모드만, 진짜 연결 주소는 아직 없어요)
  const [reqs, setReqs] = useState<CheckRequest[]>([]);
  const [reqFail, setReqFail] = useState(false); // 확인 요청을 못 읽었나 (요청이 없는 것과 구분해요)
  const [reqPick, setReqPick] = useState<Record<string, string[]>>({});
  const [reqText, setReqText] = useState<Record<string, string>>({});
  const [reqDirect, setReqDirect] = useState<Record<string, boolean>>({});
  const [reqDone, setReqDone] = useState<string[]>([]); // 방금 답한 요청 "어르신|주제"
  // 확인 요청: 진짜 연결이면 재훈 GET /api/caregiver-requests (은혜 12/14), 예시 모드면 예시 데이터
  // 방문 전 알림 (은혜 12/14): 진짜 연결이면 GET /api/caregiver-todos 로 받아 어르신별로 나눠요. 예시 모드는 e.visitTodos (lib/mock.ts)
  const [liveTodos, setLiveTodos] = useState<Record<string, NonNullable<Elder["visitTodos"]>>>({});
  const loadTodos = () => {
    if (!LIVE) return;
    memoApi.listTodos().then((list) => {
      const by: Record<string, NonNullable<Elder["visitTodos"]>> = {};
      list.forEach((t) => (by[t.elderId] ??= []).push({ date: t.date, text: t.text, topic: t.topic, missed: t.missed }));
      setLiveTodos(by);
    }).catch(() => {}); // 못 받으면 알림 칸만 비어요 (기록은 그대로 할 수 있어요)
  };
  const todosOf = (x: Elder) => (LIVE ? liveTodos[x.id] ?? [] : x.visitTodos ?? []);
  const loadReqs = () => (LIVE ? memoApi.listRequests().then(setReqs) : api.getDashboard().then((d) => setReqs(Object.values(d.requests)))).then(() => setReqFail(false)).catch(() => setReqFail(true));
  const [saveErr, setSaveErr] = useState("");
  const [reqErr, setReqErr] = useState<{ k: string; text: string } | null>(null); // 답 보내기 실패: 그 요청 칸에 보여요
  // 말하기: 시연은 크롬 음성 인식, 진짜 연결은 녹음 → 재훈 /api/transcribe (Deepgram)
  const speech = useSpeech();
  const recorder = useRecorder();
  const sp = LIVE ? recorder : { ...speech, sending: false, unsure: [] as string[], canRetry: false, cancel: speech.stop, retry: () => {} };
  const micBusy = sp.listening || sp.sending; // 말하는 중·글로 바꾸는 중에는 다음으로 못 넘어가요 (방금 한 말이 빠지지 않게)
  // 실제 날짜는 어르신 목록을 받은 뒤에 읽어요 (미리 만들어 둔 화면에 날짜가 굳지 않게)
  const [today, setToday] = useState(DEMO_TODAY);
  const done = (x: Elder) => lastRecord(x)?.date === today.md;
  // 다시 연락할 분: 방금 [못 만났어요]로 남긴 분 + 화면을 새로 열어도 오늘 마지막 기록이 "못 만남"인 분 (12/16)
  // 진짜 연결의 목록은 같은 날이면 못 만난 기록이 늘 뒤에 와서(app/api/elders) 순서를 알 수 없어요 → 오늘 만난 기록이 하나도 없을 때만
  const callAgain = (x: Elder) => {
    const t = x.records.filter((r) => r.date === today.md).map((r) => r.text.startsWith("(못 만남"));
    return Boolean(againAt[x.id]) || (LIVE ? t.length > 0 && t.every(Boolean) : t.at(-1) === true);
  };
  const [day, setDay] = useState<string | null>(null); // 첫 화면 주간 줄에서 고른 날 "2026-12-12" (없으면 오늘)

  const load = () => (LIVE ? memoApi.listElders() : api.getElders().then((all) => all.filter((x) => x.worker === DEMO_WORKER)))
    .then((x) => { if (LIVE) setToday(getToday()); setElders(x); setLoadError(""); })
    .catch((err) => setLoadError(LIVE && err instanceof Error ? err.message : "어르신 목록을 불러오지 못했어요. 인터넷 연결을 확인해 주세요."));
  useEffect(() => { load(); loadReqs(); loadTodos(); }, []);
  // 다른 앱이나 창에 다녀오면 새 확인 요청이 왔는지 다시 봐요 (가장 짧게 1분 간격)
  useEffect(() => {
    if (!LIVE) return;
    let at = Date.now();
    const back = () => { if (document.hidden || Date.now() - at < 60_000) return; at = Date.now(); loadReqs(); };
    document.addEventListener("visibilitychange", back); window.addEventListener("focus", back);
    return () => { document.removeEventListener("visibilitychange", back); window.removeEventListener("focus", back); };
  }, []);  
  useEffect(() => {
    if (!LIVE) return;
    const nextDay = new Date();
    nextDay.setHours(24, 0, 0, 0);
    const timer = window.setTimeout(() => { setToday(getToday()); setAgainAt({}); }, nextDay.getTime() - Date.now());
    return () => window.clearTimeout(timer);
  }, [today.iso]);
  // 목록으로 돌아오면 보던 자리로, 다른 화면은 맨 위부터
  const listY = useRef(0);
  useEffect(() => { sp.cancel(); if (scr === "home") listY.current = 0; window.scrollTo(0, scr === "list" ? listY.current : 0); }, [scr, who, met]); // eslint-disable-line react-hooks/exhaustive-deps
  // "다시 연락" 시각은 새로고침해도 남게 이 창에 오늘 것만 적어 둬요 (readAgain)
  useEffect(() => {
    if (elders) try { sessionStorage.setItem(`again:${today.iso}`, JSON.stringify(againAt)); } catch { /* 저장 공간을 못 쓰면 화면에서만 기억해요 */ }
  }, [elders, againAt, today.iso]);
  useEffect(() => { if (who && scr === "record" && met) keepDraft(who, today.iso, memo); }, [who, scr, met, memo, today.iso]);
  // AI가 안 됐다는 안내는 화면 가운데로 올려서 바로 보이게 해요
  useEffect(() => { if (fail && scr === "record") document.querySelector(".fail-box")?.scrollIntoView({ block: "center" }); }, [fail, scr]);
  useEffect(() => {
    if (scr !== "complete") return;
    let active = true;
    let timer: number | undefined;
    const animations = completionCheck.current?.getAnimations() ?? [];
    void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
      if (!active) return;
      timer = window.setTimeout(() => {
        setHistBack("list");
        setScr("history");
      }, 2000);
    });
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [scr]);

  const e = elders?.find((x) => x.id === who) ?? null;

  /* ---------- 동작 ---------- */
  const pick = (id: string, screen: "history" | "record") => {
    if (scr === "list") listY.current = window.scrollY;
    const old = screen === "record" ? draftOf(id, today.iso) : "";
    setWho(id); setSaved(null); setMemo(old); setRestored(Boolean(old)); setReqUrgent(null); setWay(null); setRes(null); setFail(null); setMet(null); setMissedPick(""); setSaveErr(""); setReqErr(null); sp.setError("");
    setCalMonth(null); setCalPick(null); setHistBack(scr === "elders" ? "elders" : "list");
    setScr(screen);
  };
  const applyElder = (out: { elder: Elder }) => setElders((list) => list!.map((x) => (x.id === who ? out.elder : x)));

  const analyze = async () => {
    if (!way || !e) return;
    const my = ++tagTurn.current;
    setScr("loading"); mealBad.current = []; setSaidYes([]); setFail(null); setAns({}); setMoreQ([]); setMoreText(""); setSpoken([]); setSaveErr("");
    try {
      const r = await memoApi.analyze({ 사례번호: e.id, 일자: today.iso, 방식: way, 메모: memo.trim() }, e.worker);
      if (my !== tagTurn.current) return;
      if (!r.성공) { setFail(r.오류); setScr("record"); return; }
      // 종료시간: 메모에서 말하지 않았으면 메모를 남긴 지금 시각을 넣어요. 시작시간은 제공지 화면에서 직접 넣어요 (은혜 12/15)
      // 메모에 시작시간만 있으면 여기서 종료시간이 생기니, 소요시간도 같이 계산해 둬요 (안 그러면 DB에 소요시간이 비어요)
      const 칸 = timeOf(r.칸, "종료시간") ? r.칸 : withMins({ ...r.칸, 종료시간: { 값: nowHm() } });
      setRes({ rec: r.기록, ask: r.되묻기, log: r.업무일지_초안.업무내용, fields: 칸, hints: r.긴급_확인, notUrgent: [], issues: r.뺀것, hintFrom: {} });
      setScr(r.되묻기?.length ? "ask" : "confirm");
    } catch {
      if (my !== tagTurn.current) return;
      setFail({ 종류: "AI 응답 오류", 안내: "메모를 정리하지 못했어요. 메모는 그대로 있어요." }); setScr("record");
    }
  };

  // 이유 버튼: 여러 개 가능, "모르겠어요"는 다른 버튼과 같이 못 눌러요 (항목마다 따로)
  const ansOf = (항목: string) => ans[항목] ?? 빈답;
  const setAnsOf = (항목: string, f: (a: Ans) => Ans) => setAns((m) => ({ ...m, [항목]: f(m[항목] ?? 빈답) }));
  const toggle = (b: string, a: 되묻기) => setAnsOf(a.항목, (x) => {
    const p = x.picks;
    if (b === 모름) return { ...x, picks: p.includes(모름) ? [] : [모름] };
    const rest = p.filter((y) => y !== 모름);
    if (!a.여러_개_선택) return { ...x, picks: rest.includes(b) ? [] : [b] };
    return { ...x, picks: rest.includes(b) ? rest.filter((y) => y !== b) : [...rest, b] };
  });
  // 한 줄이 답해졌나: "같나요"는 [네] 또는 [아니에요]+이유, "이유"는 버튼이나 직접 말한 내용
  const answered = (a: 되묻기) => { const x = ansOf(a.항목); return (a.종류 === "같나요" && x.same === true) || ((a.종류 === "이유" || x.same === false) && (x.picks.length > 0 || x.text.trim() !== "")); };
  const setRec = (f: (r: 기록) => 기록) => setRes((d) => d && { ...d, rec: f(d.rec) });
  // 이유를 새로 정하면 원문도 이번 답으로 바꿔요 (없으면 비워요). [아니에요, 달라요]인데 지난번 말씀이 남아 있으면 안 돼서요
  const setReason = (항목: string, 이유: string[], 원문?: string) =>
    setRec((r) => ({ ...r, 변화한점: r.변화한점.map((v) => { if (v.항목 !== 항목) return v; const { 이유_원문: _old, ...rest } = v; return 원문 ? { ...rest, 이유, 이유_원문: 원문 } : { ...rest, 이유 }; }) }));  
  const addOriginal = (항목: string, 말: string) =>
    setRec((r) => ({ ...r, 변화한점: r.변화한점.map((v) => v.항목 !== 항목 ? v : { ...v, 이유_원문: v.이유_원문 && v.이유_원문 !== 말 ? `${v.이유_원문} / ${말}` : 말 }) }));

  // 직접 말한 내용은 저장만 해요. AI가 다시 읽는 두 번째 호출은 이번 마감에서 보류 (12/14 은혜 결정)
  // → 급한 일이면 생활지원사가 저장 전 확인의 "긴급 직접 고르기"에서 골라요
  // 다만 직접 말한 내용에 긴급한 낱말이 있으면 저장 전에 "긴급인가요?"를 꼭 물어봐요 (AI를 부르지 않고 낱말만 봐요 · 12/16)
  const finishAsk = (said: string[]) => {
    const found = said.flatMap((t) => memoApi.urgentIn(t).map((kind) => [kind, t] as const));
    setRes((d) => {
      if (!d) return d;
      const known = new Set<string>([...d.hints, ...d.notUrgent, ...d.rec.체크해야할점.flatMap((c) => c.긴급)]);
      const fresh = found.filter(([kind], i) => !known.has(kind) && found.findIndex((x) => x[0] === kind) === i);
      return fresh.length ? { ...d, hints: [...d.hints, ...fresh.map((x) => x[0])], hintFrom: { ...d.hintFrom, ...Object.fromEntries(fresh) } } : d;
    });
    setScr("confirm");
  };
  const askDone = (asks: 되묻기[]) => {
    const said: string[] = [], more: typeof moreQ = [];
    for (const a of asks) {
      const x = ansOf(a.항목);
      if (a.종류 === "같나요" && x.same) { setReason(a.항목, a.지난_이유, a.지난_이유_원문); continue; }
      const d = x.text.trim();
      const 이유 = [...x.picks.map((p) => (p === 모름 ? "모름" : p)), ...(d ? ["기타"] : [])];
      setReason(a.항목, 이유.length ? 이유 : ["모름"], d || undefined);
      if (d) said.push(d);
      for (const p of x.picks) if (a.한마디_더?.[p]) more.push({ 항목: a.항목, b: p, q: a.한마디_더[p] });
    }
    setSpoken(said);
    if (more.length) { setMoreQ(more); setMoreText(""); setScr("more"); return; }
    finishAsk(said);
  };
  const moreNext = (skip: boolean) => {
    const t = moreText.trim(), cur = moreQ[0];
    if (!skip && t) addOriginal(cur.항목, t);
    const rest = moreQ.slice(1), soFar = [...spoken, ...(skip ? [] : [t])];
    setSpoken(soFar); setMoreText("");
    if (rest.length) { setMoreQ(rest); return; }
    finishAsk(soFar);
  };
  // 긴급 직접 고르기 (따로 버튼 없이 태그 확인 화면에서): 고르면 체크해야 할 점에 직접_표시 줄을 더하고, 다시 누르면 빼요
  const toggleDirect = (kind: 긴급종류) => setRec((r) => {
    const has = r.체크해야할점.some((c) => c.직접_표시?.includes(kind));
    if (has) return { ...r, 체크해야할점: r.체크해야할점.filter((c) => !c.직접_표시?.includes(kind)) };
    const row = urgentRow(kind, "");
    return { ...r, 체크해야할점: [{ ...row, 할_일: `${kind} — 생활지원사가 직접 고름 · 바로 전화로 보고`, 직접_표시: [kind] }, ...r.체크해야할점] };
  });
  // 긴급 확인 답하기: 네 → 체크해야 할 점에 긴급 줄을 더해요 / 아니에요 → 저장할 때 "긴급 아님 확인"으로 남겨요
  const answerHint = (kind: string, yes: boolean) => { if (yes) setSaidYes((a) => [...a, kind]); setRes((d) => d && {
    ...d,
    hints: d.hints.filter((h) => h !== kind),
    ...(yes ? { rec: { ...d.rec, 체크해야할점: [urgentRow(kind, d.hintFrom[kind] ?? d.rec.메모), ...d.rec.체크해야할점] } } : { notUrgent: [...d.notUrgent, kind] }),
  }); };
  // [네, 긴급이에요]를 잘못 눌렀을 때: 그 줄을 빼고 다시 물어봐요
  const undoHint = (kind: string) => { setSaidYes((a) => a.filter((k) => k !== kind)); setRes((d) => {
    const at = d ? d.rec.체크해야할점.findIndex((c) => c.긴급.some((g) => g === kind) && !c.직접_표시?.length) : -1;
    return d && at >= 0 ? { ...d, hints: [...d.hints, kind], rec: { ...d.rec, 체크해야할점: d.rec.체크해야할점.filter((_, n) => n !== at) } } : d;
  }); };

  const save = async () => {
    if (!res || !e || res.hints.length) return;
    setBusy(true); setSaveErr("");
    try {
      const em = res.rec.체크해야할점.some((c) => c.긴급.length);
      const out = await memoApi.save(e, res.rec, res.log, (res.ask ?? []).map((a) => a.항목), res.notUrgent, res.fields);
      const log = out.업무내용 ?? res.log; // 진짜 연결이면 저장한 글(시작말 포함)을 그대로 보여 줘요
      if (log !== res.log) setRes({ ...res, log });
      applyElder(out); keepDraft(e.id, today.iso, "");
      setAgainAt((a) => { const n = { ...a }; delete n[e.id]; return n; });
      setSaved({ em, where: out.where, unsaved: out.unsaved, id: out.id, kept: keptOf(res.fields, log) });
      setLogs((l) => [{ id: e.id, recId: out.id, date: today.iso, way: res.rec.방식, text: log, start: timeOf(res.fields, "시작시간"), end: timeOf(res.fields, "종료시간"), memo: res.rec.메모 }, ...l.filter((x) => !(x.id === e.id && x.date === today.iso))]);
      loadTodos(); // 방금 남긴 할 일이 바로 보이게
      setScr("log"); // 4단계 업무일지 확인
    } catch (err) {
      setSaveErr(`저장하지 못했어요. ${LIVE && err instanceof Error ? err.message + " " : ""}쓴 내용은 이 화면에 남아 있어요.`);
    } finally { setBusy(false); }
  };
  const saveMissed = async () => {
    if (!e || !way || !missedPick) return;
    setBusy(true); setSaveErr("");
    try {
      const out = await memoApi.saveMissed(e, today.iso, way, missedPick);
      applyElder(out);
      const at = plus1h();
      setAgainAt((a) => ({ ...a, [e.id]: at }));
      setSaved({ em: false, where: out.where, missed: `${way} · ${missedPick}`, again: at }); loadTodos(); setScr("history");
    } catch (err) { setSaveErr(`저장하지 못했어요. ${LIVE && err instanceof Error ? err.message + " " : ""}다시 눌러 주세요.`); } finally { setBusy(false); }
  };
  const saveMemoOnly = async () => {
    if (!e || !way || !memo.trim()) return;
    setBusy(true); setSaveErr("");
    try { const out = await memoApi.saveMemoOnly(e, today.iso, way, memo); applyElder(out); keepDraft(e.id, today.iso, ""); setAgainAt((a) => { const n = { ...a }; delete n[e.id]; return n; }); setSaved({ em: false, where: out.where, memoOnly: true, urgent: memoApi.urgentIn(memo) }); loadTodos(); setScr("history"); }
    catch (err) { setSaveErr(`저장하지 못했어요. ${LIVE && err instanceof Error ? err.message + " " : ""}메모는 그대로 있어요. 다시 눌러 주세요.`); } finally { setBusy(false); }
  };
  const answerReq = async (r: CheckRequest) => {
    const k = `${r.elderId}|${r.topic}`, picks = reqPick[k] ?? [], t = (reqText[k] ?? "").trim();
    const text = [...picks, ...(t ? [t] : [])].join(", ");
    if (!text) return;
    setBusy(true); setReqErr(null);
    try {
      if (LIVE) setReqs(await memoApi.answerRequest(r.elderId, r.topic, text)); // POST /api/caregiver-requests → 남은 요청 목록
      else { const d = await api.answerRequest(r.elderId, r.topic, text, true); setReqs(Object.values(d.requests)); }
      setReqDone((x) => [...x, k]);
      const words = memoApi.urgentIn(text); setReqUrgent(words.length ? { id: r.elderId, words } : null);
    } catch (err) {
      const st = (err as { status?: number }).status;
      if (LIVE && st === 409) loadReqs(); // 이미 답했거나 없는 요청 → 목록을 새로 받아요
      setReqErr({ k, text: LIVE && st === 409 && err instanceof Error ? err.message : `답을 보내지 못했어요. ${LIVE && err instanceof Error ? err.message + " " : ""}쓴 답은 그대로 있어요. 다시 눌러 주세요.` });
    } finally { setBusy(false); }
  };

  /* ---------- 화면 조각 ---------- */
  // 저장 실패 안내: 아래 단추 줄은 늘 화면에 붙어 있어서, 누른 단추 바로 위에 보여요
  const footErr = saveErr && <div className="srmsg foot-err" role="alert">{saveErr}</div>;
  const appbar = (title: string, back?: () => void) => (
    <div className="appbar">
      {back && <button className="back" disabled={busy} onClick={back} aria-label="뒤로"><IconBack /></button>}
      <span className="ttl">{title}</span>
    </div>
  );
  // 단계 바 (혜림 12/14): 번호 동그라미를 선으로 이어요 · 끝난 단계는 ✓
  const prog = (at: number, skipAsk?: boolean) => (
    <ol className="stepper" aria-label="진행 단계">
      {PROG.map((p, i) => {
        const sk = i === 1 && skipAsk && at > 1;
        const cls = sk ? "skip" : i < at ? "done" : i === at ? "now" : "";
        return (
          <li key={p} className={cls} aria-current={i === at ? "step" : undefined}>
            <span className="dot">{i < at && !sk ? "✓" : i + 1}</span>
            <span className="nm">{sk ? "이유 (없음)" : p}</span>
          </li>
        );
      })}
    </ol>
  );
  const clock = `${Math.floor(sp.seconds / 60)}:${String(sp.seconds % 60).padStart(2, "0")}`;
  const micBtn = (onText: OnText, sm = false) => (
    <span className={`mic-ring ${sm ? "sm" : ""} ${sp.listening ? "on" : ""}`}>
      {sm && <span className="mic-fx" aria-hidden="true"><i /><i /><i /></span>}
      <button type="button" className={`mic ${sm ? "sm" : "mic-character"} ${sp.listening ? "recording" : ""}`}
        aria-label={sp.listening ? "말하기 멈추기" : "말하기 시작"}
        disabled={sp.sending} onClick={() => (sp.listening ? sp.stop() : sp.start(onText))}>
        {sm ? <IconMic /> : (
          <>
            {sp.listening && (
              <span className="mic-aurora" aria-hidden="true">
                <i /><i /><i /><i /><i />
              </span>
            )}
            <picture className="mic-character-art">
              <source srcSet="/ai-bot-still.webp" media="(prefers-reduced-motion: reduce)" />
              <Image src={sp.listening ? "/ai-bot.webp" : "/ai-bot-still.webp"} alt="" width={148} height={148} unoptimized />
            </picture>
          </>
        )}
      </button>
    </span>
  );
  // 글로 바꾸기에 실패하면 녹음을 버리지 않고 다시 보낼 수 있어요
  const retryBtn = sp.canRetry && !sp.sending && <button type="button" className="btn sm" onClick={sp.retry}>녹음 다시 글로 바꾸기</button>;
  const micBig = (onText: OnText) => !sp.supported ? null : (
    <>
      <div className="micwrap">
        {micBtn(onText)}
        <div className="micl" aria-live="polite">{sp.sending ? "글로 바꾸는 중…" : sp.listening ? `듣고 있어요 · ${clock} / ${MAX_TALK} · 다시 누르면 멈춰요${LIVE ? " (멈추면 글로 바꿔요)" : ""}` : "눌러서 말하기"}</div>
      </div>
      <div className="timer num"><span>{Math.floor(sp.seconds / 60)}:{String(sp.seconds % 60).padStart(2, "0")}</span> <span className="of">/ {MAX_TALK}</span></div>
      <div className="bar"><i style={{ width: `${Math.min(100, (sp.seconds / 30) * 100)}%` }} /></div>
    </>
  );
  const micSmall = (onText: OnText) => !sp.supported ? null : (
    <div className="microw">
      {micBtn(onText, true)}
      <div className="micl" aria-live="polite">{sp.sending ? "글로 바꾸는 중…" : sp.listening ? `듣고 있어요 · ${clock} / ${MAX_TALK} · 다시 누르면 멈춰요` : "눌러서 말하기"}</div>
      {retryBtn}
    </div>
  );

  /* ---------- 불러오기 상태 (상태 화면 v1 S7·S8) ---------- */
  if (loadError) return (
    <div className="cg-shell"><div className="body tint">
      <div className="srmsg">{loadError}</div>
      <button className="btn pri" onClick={load}>다시 불러오기</button>
    </div></div>
  );
  if (!elders) return <div className="cg-shell"><div className="body tint"><div className="loading"><div className="spin" /><span className="muted">어르신 목록을 불러오고 있어요</span></div></div></div>;

  /* ---------- 1. 목록 ---------- */
  /* ---------- 0. 메인 페이지 (혜림 12/14): 로그인하면 먼저 보여요 · 방문 기록 / 관리 대상 어르신 / 업무일지 초안 ---------- */
  if (scr === "home") {
    const nToday = elders.filter((x) => done(x)).length;
    return (
      <div className="cg-shell cg-glass home-shell">
        <div className="body hm">
          <div className="hm-hi"><b>{WORKER_NAME} 생활지원사님</b><span>안녕하세요</span></div>
          <section className="hm-hero">
            <div className="hm-tx">
              <small>{today.label}{LIVE ? "" : " · 가상 날짜"}</small>
              <b>오늘도 어르신 곁에서,<br />기록은 AI가 도와요</b>
              {reqFail && <div className="srmsg" role="alert">전담복지사의 확인 요청을 불러오지 못했어요. <button type="button" className="link" onClick={loadReqs}>다시 불러오기</button></div>}
              <span>담당 어르신 {elders.length}명</span>
            </div>
            <div className="hm-visual" aria-hidden="true">
              <picture className="hm-bot">
                <source srcSet="/ai-bot-still.webp" media="(prefers-reduced-motion: reduce)" />
                <Image src="/ai-bot.webp" alt="" width={148} height={148} unoptimized />
              </picture>
              {elders.length > 0 && (
                <div className="hm-avatars">
                  {elders.slice(0, 3).map((elder) => (
                    <Image key={elder.id} src={avatarOf(elder.id)} alt="" width={74} height={74} unoptimized />
                  ))}
                </div>
              )}
            </div>
          </section>
          <div className="hm-h">무엇을 할까요?</div>
          <div className="hm-grid">
            <button className="hm-tile pri" onClick={() => setScr("list")}>
              <b>방문 기록</b><span>오늘 기록 {nToday}명{reqFail ? " · 확인 요청을 못 읽었어요" : reqs.length ? ` · 확인 요청 ${reqs.length}건` : ""}</span><IconGo />
            </button>
            <button className="hm-tile" onClick={() => setScr("elders")}>
              <b>관리 대상<br />어르신 확인하기</b><span>{elders.length}명</span><IconGo />
            </button>
            <button className="hm-tile" onClick={() => setScr("logs")}>
              <b>업무일지<br />작성하기</b><span>어르신별 한 달 표</span><IconGo />
            </button>
          </div>
        </div>
        <div className="foot">
          <button className="btn pri" style={{ flex: 1 }} onClick={() => setScr("list")}>방문 기록 시작하기</button>
        </div>
      </div>
    );
  }

  /* ---------- 관리 대상 어르신 (혜림 12/14): 누르면 어르신 페이지 ---------- */
  if (scr === "elders") return (
    <div className="cg-shell">
      {appbar("관리 대상 어르신", () => setScr("home"))}
      <div className="body tint">
        <div className="muted">{elders.length}명 · 누르면 어르신 페이지(식사 통계·기록 달력)가 열려요</div>
        <div className="el-grid">
          {elders.map((x) => (
            <button key={x.id} className="el-card" onClick={() => pick(x.id, "history")}>
              <Image src={avatarOf(x.id)} alt="" width={64} height={64} unoptimized />
              <b>{x.name ?? `가상 어르신 ${x.id}`}</b>
              <span>{[x.age && `${x.age}세`, x.sex, x.dong].filter(Boolean).join(" · ")}</span>
              <span className={`badge ${x.group === "중점" ? "attn" : "gray"}`}>{x.group}돌봄군</span>
              {reqs.some((q) => q.elderId === x.id) && <span className="badge req">확인 요청</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  /* ---------- 업무일지 작성하기 (은혜 12/15): 어르신별 한 달 치 서식 제10호 표 · 고쳐 저장 → ServiceLogBook.tsx ---------- */
  if (scr === "logs") return <ServiceLogBook elders={elders} todayIso={today.iso} fresh={logs} bar={appbar} onBack={() => setScr("home")} />;

  if (scr === "list") {
    // 선택한 주의 월요일부터 선택한 날짜까지 방문·전화 기록을 집계해요. "완료"는 제공계획의 방문과 전화를 둘 다 채웠을 때예요 (은혜 12/16)
    const base = new Date(`${today.iso}T00:00:00`), pickIso = day ?? today.iso, picked = new Date(`${pickIso}T00:00:00`);
    const iso = (t: Date) => t.toLocaleDateString("sv-SE"), mdOf = (t: Date) => `${t.getMonth() + 1}/${t.getDate()}`;
    const mon = new Date(picked); mon.setDate(picked.getDate() - ((picked.getDay() + 6) % 7));
    const week = Array.from({ length: 7 }, (_, i) => { const t = new Date(mon); t.setDate(mon.getDate() + i); return t; });
    const shift = (k: number) => { const t = new Date(picked); t.setDate(picked.getDate() + 7 * k); setDay(iso(t > base ? base : t)); };
    const isToday = pickIso === today.iso, pmd = mdOf(picked);
    const recOn = (x: Elder, t: Date) => {
      const dateIso = iso(t), dateMd = mdOf(t);
      return x.records.findLast((r) => r.date === dateIso || r.date === dateMd);
    };
    const weekDates = new Set(week.filter((t) => t <= picked).flatMap((t) => [iso(t), mdOf(t)]));
    // 못 만난 기록은 횟수에서 빼요. "받지 않음"은 전화 기록일 때만 봐요 ("병원 진료를 받지 않으셨대요" 같은 방문 기록이 빠지지 않게)
    const missed = (r: Elder["records"][number]) => /못 만남|전화 안 받음|방문했는데 안 계심|장기부재/.test(r.text) || (r.way === "전화" && /받지 않/.test(r.text));
    const order = elders.map((x, i) => {
      const records = x.records.filter((r) => weekDates.has(r.date) && !missed(r));
      const planned = x.weekPlan;
      const calls = records.filter((r) => r.way === "전화").length;
      const visits = records.length - calls;
      const planComplete = planned ? visits >= (planned.방문 ?? 0) && calls >= (planned.전화 ?? 0) : visits >= 1;
      return { x, no: i + 1, planned, calls, visits, planComplete };
    });
    const hasPlan = order.some(({ planned }) => planned);
    const completed = order.filter(({ planComplete }) => planComplete);
    // 확인 요청이 왔거나 다시 연락할 분은 이번 주 계획을 다 채웠어도 위에 보여 줘요
    const waiting = (x: Elder) => isToday && (callAgain(x) || reqs.some((q) => q.elderId === x.id));
    const pending = order.filter(({ x, planComplete }) => !planComplete || waiting(x)).sort((a, b) => Number(waiting(b.x)) - Number(waiting(a.x)));
    const weekComplete = completed.length, below = completed.filter(({ x }) => !waiting(x));
    const oldest = new Date(base); oldest.setDate(base.getDate() - 28); // 4주 전까지 (화면에 넣은 기록 범위)
    return (
      <div className="cg-shell">
        {appbar("방문 기록", () => setScr("home"))}
        <div className="body tint">
          <section className="wk-card" aria-label="날짜 고르기">
            <div className="wk-h">
              <div><b>{picked.getMonth() + 1}월 {picked.getDate()}일 ({"일월화수목금토"[picked.getDay()]})</b><small>{isToday ? (LIVE ? "오늘" : "오늘 · 가상 날짜") : "지난 날짜"}</small></div>
              <button className="wk-nav" onClick={() => shift(-1)} disabled={week[0] <= oldest} aria-label="지난주">←</button>
              <button className="wk-nav" onClick={() => shift(1)} disabled={week[6] >= base} aria-label="다음 주">→</button>
            </div>
            <div className="wk-days" role="tablist">
              {week.map((t) => {
                const k = iso(t), future = t > base, has = elders.some((x) => recOn(x, t));
                return (
                  <button key={k} role="tab" aria-selected={k === pickIso} className={`${k === pickIso ? "on" : ""} ${k === today.iso ? "today" : ""}`} disabled={future || t < oldest} onClick={() => setDay(k === today.iso ? null : k)}>
                    <span>{"월화수목금토일"[(t.getDay() + 6) % 7]}</span><b>{String(t.getDate()).padStart(2, "0")}</b><i className={has ? "has" : ""} aria-hidden="true" />
                  </button>
                );
              })}
            </div>
            <div className="wk-p"><span>이번주 확인할 어르신{hasPlan && <small className="ref">참고</small>}</span><b aria-live="polite">{weekComplete} / {order.length}명</b></div>
            <div className="wk-pb" role="progressbar" aria-label="이번주 확인할 어르신" aria-valuetext={`${order.length}명 중 ${weekComplete}명 완료`} aria-valuenow={weekComplete} aria-valuemax={Math.max(1, order.length)}>
              <i style={{ width: `${(weekComplete / Math.max(1, order.length)) * 100}%` }} />
            </div>
            <div className="wk-note">{mdOf(week[0])}~{mdOf(week[6])} · {hasPlan ? <>선택한 날짜까지 방문과 전화를 계획만큼 한 어르신 수예요.<br />제공계획을 잊지 않게 보여 주는 참고 숫자예요. 어르신 사정에 따라 달라져도 괜찮아요.</> : "선택한 날짜까지 방문한 어르신 수예요."}</div>
          </section>
          <div className="wk-title"><b>{isToday ? (hasPlan ? `담당 어르신 ${elders.length}명` : "오늘 방문 일정") : `${pmd} 방문 기록`}</b>{!isToday && <button className="link" onClick={() => setDay(null)}>오늘로</button>}</div>
          {elders.length === 0 && <div className="field"><b>아직 담당 어르신이 없어요</b><div className="muted">배정이 끝나면 이 목록에 보여요.</div></div>}
          {(() => {
            const row = ({ x, no, planned, visits, calls, planComplete }: (typeof order)[number]) => {
              const r = recOn(x, picked), again = isToday && callAgain(x);
              const hasRequest = isToday && reqs.some((q) => q.elderId === x.id);
              const entry = isToday && (!planComplete || !r || again || hasRequest) ? "record" : "history"; // 완료여도 오늘 기록이 없으면 기록 화면으로 (은혜 12/16)
              const weekLine = planned ? `계획 방문 ${visits}/${planned.방문 ?? 0} · 전화 ${calls}/${planned.전화 ?? 0}` : null;
              const recordLine = r ? `${r.date} ${r.way ?? ""} · 식사 ${r.meal ?? "—"}` : isToday ? "아직 기록이 없어요" : "이 날 기록 없음";
              return (
                <button key={x.id} className={`row ${planComplete ? "done" : ""}`} onClick={() => pick(x.id, entry)}>
                  <span className="no">{no}</span>
                  <Image className="row-pf" src={avatarOf(x.id)} alt="" width={44} height={44} unoptimized />
                  <span className="tx">
                    <span className="nm">{x.name ?? `가상 어르신 ${x.id}`}</span>
                    <span className="muted">{weekLine ?? recordLine}</span>
                    {!isToday && weekLine && <span className="muted">{recordLine}</span>}
                    {hasRequest && <span className="badge req">확인 요청</span>}
                    {again && <span className="badge again">다시 연락{againAt[x.id] ? ` ${againAt[x.id]}` : ""}</span>}
                  </span>
                  <span className={`badge wk-status ${planComplete ? "ok" : "pending"}`}>
                    {planComplete ? <><IconCheck />완료</> : <><IconPencil />기록하기</>}
                  </span>
                </button>
              );
            };
            return (<>
              {pending.map(row)}
              {below.length > 0 && <div className="wk-title"><b className="soft">{hasPlan ? "이번 주 계획만큼 연락한 분" : "이번 주 방문한 분"} {below.length}명</b></div>}
              {below.map(row)}
            </>);
          })()}
          <p className="muted">{LIVE ? `담당 어르신 ${elders.length}명` : `가상 생활지원사 ${DEMO_WORKER} 담당 ${elders.length}명 (해나 달서구 더미데이터)`} · 실제는 평균 약 15명 (사업안내 76·78쪽)</p>
          <p className="muted">{LIVE ? "어르신은 모두 가상이에요. 말하기는 Deepgram, 정리는 제미나이가 해요. 저장 전에 꼭 확인해 주세요." : "시연용이에요. 어르신과 기록은 모두 가상이고, AI 결과는 미리 정한 예시예요."}</p>
        </div>
      </div>
    );
  }
  if (!e) return null;

  /* ---------- 2. 첫 화면: 방식 + [만났어요]/[못 만났어요] → 메모 또는 안전확인 결과 (12/11 은혜 결정) ---------- */
  const todos = todosOf(e);
  if (scr === "record") return (
    <div className="cg-shell cg-glass record-shell">
      {appbar(label(e), () => (met === null ? setScr("list") : (setMet(null), setMissedPick(""), setSaveErr(""))))}
      {prog(0)}
      <div className="body">
        {callAgain(e) && <div className="again-box"><b>{againAt[e.id] ? `${againAt[e.id]}쯤 ` : ""}다시 연락해 주세요</b><span>지난번에 연락이 안 됐어요. 이번 결과도 따로 기록돼요.</span></div>}
        {/* 방문 전 알림 (B 요구사항 버전 3 UI-8-2, 은혜): 지난번에 "다음 방문 확인"으로 남긴 할 일. 없으면 칸을 숨겨요 */}
        {todos.length > 0 && (
          <div className="visit-todo"><b>지난번에 확인하기로 한 것</b>
            <ul>{todos.map((t, i) => <li key={i}><span>{t.text}</span><small>{t.date} 기록{t.missed && <em className="missed"> · {t.missed}에 확인 못 함</em>}</small></li>)}</ul></div>
        )}
        {/* 전담복지사 확인 요청: 어르신께 여쭤보고 답해요. 버튼은 이유 묻기와 같아요 (항목별 이유 + 모르겠어요 + 직접 말하기 · 12/14 은혜)
            주제가 "기타"면 이유 버튼 없이 직접 말하기만. 답은 전담복지사 화면에 글 그대로 보여요. 어디에 띄울지·답을 어디에 저장할지는 은혜·채은이 정하는 중 */}
        {reqs.filter((r) => r.elderId === e.id).map((r) => {
          const k = `${r.elderId}|${r.topic}`, picks = reqPick[k] ?? [], btns = r.topic === "기타" ? [] : reasonButtons(r.topic).버튼;
          const direct = !btns.length || !!reqDirect[k]; // "기타"는 직접 말하기만
          const tog = (b: string) => setReqPick((m) => ({ ...m, [k]: b === 모름 ? (picks.includes(모름) ? [] : [모름]) : picks.includes(b) ? picks.filter((y) => y !== b) : [...picks.filter((y) => y !== 모름), b] }));
          return (
            <div key={k} className="req-box">
              <b>전담복지사가 물어봤어요 · {r.topic}</b>
              <span>{r.date} 요청 · 어르신께 이유를 여쭤보고 {btns.length ? "골라" : "말해"} 주세요{r.note && <> · 덧붙인 말 &ldquo;{r.note}&rdquo;</>}</span>
              {btns.length > 0 && (
                <div className="opts multi" role="group" aria-label={`${r.topic} 이유 고르기`}>
                  {btns.map((b) => { const on = picks.includes(b); return <button key={b} aria-pressed={on} className={`${b === 모름 ? "alt" : ""} ${on ? "on" : ""}`} onClick={() => tog(b)}><span className="ck" aria-hidden="true">{on ? "✓" : ""}</span>{b}</button>; })}
                  <button className={`direct ${direct ? "on" : ""}`} onClick={() => setReqDirect((m) => ({ ...m, [k]: !direct }))}>{sp.supported ? "직접 말하기 🎤" : "직접 쓰기 ✏️"}</button>
                </div>
              )}
              {direct && (
                <div className="field direct-box">
                  <label className="lab" htmlFor={`rq-${k}`}>어르신이 하신 말씀</label>
                  {micSmall((add) => setReqText((m) => ({ ...m, [k]: add(m[k] ?? "") })))}
                  <textarea id={`rq-${k}`} value={reqText[k] ?? ""} onChange={(ev) => setReqText((m) => ({ ...m, [k]: ev.target.value }))} placeholder="예: 반찬이 떨어졌대요" />
                  <div className="muted">말한 그대로 전담복지사 화면에 보여요</div>
                </div>
              )}
              {reqErr?.k === k && <div className="srmsg" role="alert">{reqErr.text}</div>}
              <button className="btn sm pri" disabled={busy || micBusy || (!picks.length && !(reqText[k] ?? "").trim())} onClick={() => answerReq(r)}>답 보내기</button>
            </div>
          );
        })}
        {/* 이미 답한 요청이라 칸이 없어졌을 때도 왜 안 보내졌는지 보여요 */}
        {reqErr?.k.startsWith(`${e.id}|`) && !reqs.some((r) => `${r.elderId}|${r.topic}` === reqErr.k) && <div className="srmsg" role="alert">{reqErr.text}</div>}
        {reqDone.some((k) => k.startsWith(`${e.id}|`)) && <div className="ok"><IconCheck /><span>답을 보냈어요 · 전담복지사 화면에 글 그대로 바로 보여요</span></div>}
        {/* 답에 긴급한 말이 있으면 전화하라고 알려요. 답은 긴급 칸에 올라가지 않아요 */}
        {reqUrgent?.id === e.id && (
          <div className="cg-em-alert" role="alert">
            <b><IconWarn /> 긴급일 수 있어요 · {reqUrgent.words.join(", ")}</b>
            <span>급한 일이면 전담복지사에게 바로 전화해 주세요. 보낸 답은 긴급 칸에 올라가지 않아요.</span>
          </div>
        )}
        {!e.records.length && <div className="box record-state first-visit"><b>첫 방문 기록이에요</b><span>오늘 기록부터 차곡차곡 남아요.</span></div>}

        <div>
          <div className="lab">어떻게 확인하셨어요?</div>
          <div className="seg" role="radiogroup" aria-label="방식">
            {(["방문", "전화"] as 방식[]).map((w) => (
              <button key={w} role="radio" aria-checked={way === w} className={way === w ? "on" : ""} onClick={() => { setWay(w); setMissedPick(""); }}>{w === "방문" ? "🏠 방문" : "📞 전화"}</button>
            ))}
          </div>
        </div>

        {met === null && (
          <div>
            <div className="lab">{way === "전화" ? "어르신과 통화가 됐나요?" : "어르신과 연락이 됐나요?"}</div>
            {!way && <div className="muted" style={{ marginBottom: 6 }}>먼저 방문인지 전화인지 골라 주세요</div>}
            <div className="met-pick">
              <button className="met yes" disabled={!way} onClick={() => setMet(true)}><b>{metWord[0]}</b><span>메모 남기기</span></button>
              <button className="met no" disabled={!way} onClick={() => { setMet(false); setFail(null); }}><b>{metWord[1]}</b><span>메모 없이 저장</span></button>
            </div>
          </div>
        )}

        {met === false && (
          <div className="missed" id="missed">
            <div className="lab">{metWord[1]} · 어떤 경우인가요?</div>
            <div className="opts one">
              {못만남_보기[way!].map((m) => <button key={m} className={missedPick === m ? "on" : ""} onClick={() => setMissedPick(m)}>{m}</button>)}
            </div>
            <div className="muted">메모 없이 저장해요. AI는 부르지 않아요. 1시간 뒤 다시 연락하라고 목록에 표시돼요.</div>
          </div>
        )}

        {met === true && (
          <div className="record-entry">
            <div className="prompt">{way === "전화" ? "전화를 마쳤으면" : "방문을 마쳤으면"} 오늘 들은 것·본 것을 {sp.supported ? "말하거나 " : ""}적어 주세요</div>
            {restored && <div className="box">쓰던 메모를 이어서 보여 드려요. <button type="button" className="link" onClick={() => { setMemo(""); setRestored(false); }}>지우고 새로 쓰기</button></div>}
            {micBig(setMemo)}
            <div className="srmsg" role="status">{sp.error}</div>
            {retryBtn}
            {/* AI가 안 돼도 메모에 긴급한 말이 있으면 바로 알려요 (인터넷 없이 낱말만 봐요) */}
            {fail && memoApi.urgentIn(memo).length > 0 && (
              <div className="cg-em-alert" role="alert">
                <b><IconWarn /> 긴급일 수 있어요 · {memoApi.urgentIn(memo).join(", ")}</b>
                <span>급한 일이면 저장보다 먼저 전담복지사에게 전화해 주세요.</span>
              </div>
            )}
            {fail && (
              <div className="fail-box" role="alert">
                <b>{fail.종류 === "메모 없음" ? "메모가 비어 있어요" : fail.종류 === "메모 길이" ? "메모가 너무 길어요" : "AI가 정리하지 못했어요"}</b>
                <span>{fail.안내}</span>
                {saveErr && <span role="alert"><b>{saveErr}</b></span>}
                <div className="fail-acts">
                  <button className="btn sm" onClick={analyze} disabled={!memo.trim() || micBusy}>다시 정리하기</button>
                  {fail.종류 !== "메모 없음" && <button className="btn sm pri" onClick={saveMemoOnly} disabled={busy || micBusy || !memo.trim()}>메모만 저장</button>}
                </div>
              </div>
            )}
            <div>
              <label className="lab" htmlFor="memo">메모{sp.supported ? " · 말한 내용이 여기에 적혀요" : ""}</label>
              <textarea id="memo" value={memo} onChange={(ev) => setMemo(ev.target.value)} placeholder="예: 점심은 반 정도 드셨어요..." />
              <div className="muted" style={{ marginTop: 4 }}>키보드의 마이크 버튼으로 말하거나 직접 써도 돼요 · 통화는 녹음하지 않아요</div>
              {sp.unsure.length > 0 && <div className="unsure">잘 안 들린 낱말이 있어요. 맞는지 봐 주세요: <b>{sp.unsure.join(", ")}</b></div>}
            </div>
            <details className="demo">
              <summary>예시 메모 넣기</summary>
              <div className="samples">
                {(e.samples ?? []).map((s) => (
                  <button key={s.label} className={memo === s.text ? "on" : ""} onClick={() => { setMemo(s.text); setFail(null); }}>
                    <i /><span><b className="s-name">{s.label} · 재훈 견본</b>&ldquo;{s.text}&rdquo;</span>
                  </button>
                ))}
                {예시메모.filter((s) => !LIVE || !s.표시.includes("실패")).map((s) => (
                  <button key={s.이름} className={memo === s.메모 ? "on" : ""} onClick={() => { setMemo(s.메모); setWay(s.방식); setFail(null); }}>
                    <i /><span><b className="s-name">{s.이름} · {s.방식}</b>&ldquo;{s.메모}&rdquo;{" "}
                      {!LIVE && s.표시.map((t) => <span key={t} className={`badge ${t === "긴급" ? "attn" : t === "실패" ? "gray" : "brand"}`}>{t}</span>)}</span>
                  </button>
                ))}
              </div>
            </details>
          </div>
        )}
      </div>
      {met !== null && (
        <div className="foot">
          {met === false && footErr}
          <button className="btn" onClick={() => { setMet(null); setMissedPick(""); setSaveErr(""); }}>다시 고르기</button>
          {met === false
            ? <button className="btn pri" style={{ flex: 1.4 }} disabled={!way || !missedPick || busy} onClick={saveMissed}>{busy ? "저장하는 중…" : "메모 없이 저장"}</button>
            : <button className="btn pri" style={{ flex: 1.4 }} disabled={!memo.trim() || !way || micBusy} onClick={analyze}>{sp.listening ? "말하기를 먼저 멈춰 주세요" : sp.sending ? "글로 바꾸는 중…" : "메모 완료"}</button>}
        </div>
      )}
    </div>
  );

  /* ---------- 정리 중 ---------- */
  if (scr === "loading") return (
    <div className="cg-shell">
      {appbar(label(e))}
      {prog(0)}
      <div className="body"><div className="loading" role="status">
        <picture className="loading-character">
          <source srcSet="/ai-bot-still.webp" media="(prefers-reduced-motion: reduce)" />
          <Image src="/ai-bot.webp" alt="" width={128} height={128} unoptimized />
        </picture>
        <b>AI가 메모를 정리하고 있어요</b>
        <div className="lsteps"><span>글 → 태그</span>›<span>업무일지 초안</span></div>
        <span className="muted">{LIVE ? "보통 몇 초면 끝나요 · 제미나이" : "시연용 예시 결과예요"}</span>
        <button className="btn sm" onClick={() => { tagTurn.current += 1; setScr("record"); }}>메모로 돌아가기</button></div></div>
    </div>
  );

  /* ---------- 5. 어르신 페이지 (혜림 12/14): 프로필 · 식사 통계 그래프 · 기록 달력 (날짜 누르면 그 날 기록) ---------- */
  if (scr === "history") {
  const st = lowStreak(e), yr = Number(today.iso.slice(0, 4)), tdy = new Date(`${today.iso}T00:00:00`);
  // 식사 통계 (혜림 12/14): 화면에는 최근 5번, 지난 기록은 옆으로 넘겨서 봐요 · 숫자는 최근 5번 기준
  const last = lastRecord(e), allMeals = e.records.filter((x) => x.meal), ms = allMeals.slice(-5);
  const cnt = (m: string) => ms.filter((x) => x.meal === m).length, H: Record<string, number> = { 많음: 3, 보통: 2, 소량: 1 };
  // 평소 (혜림 12/14): 이 어르신 자신의 평소 식사량. 평소 칸에 "원래 식사량이 적어"면 소량, 아니면 지난 기록에서 가장 많은 값(소량 빼고)
  const usualLv = /원래 식사량이 적/.test(e.usual ?? "") ? "소량" : usualMeal(e), usualTx = usualMealText(e);
  // 이번 주 (월요일부터 오늘까지) 기록 수
  const mon = new Date(tdy); mon.setDate(tdy.getDate() - ((tdy.getDay() + 6) % 7));
  const inWeek = e.records.filter((r) => { const [m, d] = r.date.split("/").map(Number); const t = new Date(yr, m - 1, d); return t >= mon && t <= tdy; }).length;
  // 달력: 보는 달 · 고른 날 (기본은 마지막 기록일)
  const month = calMonth ?? tdy.getMonth(), pickMd = calPick ?? last?.date ?? today.md;
  const first = new Date(yr, month, 1), lead = (first.getDay() + 6) % 7, days = new Date(yr, month + 1, 0).getDate();
  const recDays = new Map<string, { lo: boolean }>();
  e.records.forEach((r) => { const v = recDays.get(r.date); recDays.set(r.date, { lo: (v?.lo ?? false) || r.meal === "소량" }); });
  const firstRecMonth = Math.min(...e.records.map((r) => Number(r.date.split("/")[0]) - 1), month);
  const dayRecs = e.records.filter((r) => r.date === pickMd);
  return (
    <div className="cg-shell">
      {appbar(label(e), () => setScr(histBack))}
      <div className="body tint">
        {saved?.missed ? (
          <div className="again-box"><b>{metWord[1]} · {saved.missed}</b><span>{saved.again}쯤(1시간 뒤) 다시 연락해 주세요. 다시 한 결과도 따로 기록돼요. <small>(알림은 아직 없어요 · 목록에 표시만 해요)</small></span></div>
        ) : saved && (
          <div className="ok"><IconCheck /><span>{saved.memoOnly ? "메모만 저장했어요 · AI 정리는 안 됐어요" : "저장했어요"}
            {saved.where === "데모" ? <> · 전담복지사 화면의 어르신 기록에 바로 쌓여요{saved.em && <><br />긴급은 전담복지사 화면 맨 위에 바로 떴어요</>}</>
              : saved.where === "DB" ? <> · 전담복지사 화면에서도 볼 수 있어요{saved.em && <><br />긴급이에요. 전담복지사에게 바로 전화해 주세요</>}</>
              : <> · 내 컴퓨터 records 폴더에 저장했어요 (팀 DB 연결 전){saved.em && <><br />긴급이에요. 전담복지사에게 바로 전화해 주세요</>}</>}</span></div>
        )}
        {!!saved?.urgent?.length && (
          <div className="cg-em-alert" role="alert">
            <b><IconWarn /> 긴급일 수 있어요 · {saved.urgent.join(", ")}</b>
            <span>급한 일이면 전담복지사에게 바로 전화해 주세요. AI가 정리하지 못한 메모라 긴급 칸에는 올라가지 않았어요.</span>
            <span className="muted-w">메모에 있는 낱말만 보고 알려 드려요. 실제로 급한지는 사람이 판단해요.</span>
          </div>
        )}
        {!saved?.missed && callAgain(e) && <div className="again-box"><b>오늘 연락이 안 됐어요</b><span>{againAt[e.id] ? `${againAt[e.id]}쯤 ` : ""}다시 연락해 주세요. 다시 한 결과도 따로 기록돼요.</span></div>}
        {!!saved?.unsaved?.length && <div className="srmsg">DB에 넣을 칸이 없어서 저장하지 못한 것: <b>{saved.unsaved.join(", ")}</b></div>}
        {reqs.some((q) => q.elderId === e.id) && <div className="again-box"><b>전담복지사 확인 요청이 있어요</b><button className="btn sm pri" onClick={() => pick(e.id, "record")}>보고 답하기</button></div>}
        <section className="pf-card">
          <Image className="pf-img" src={avatarOf(e.id)} alt="" width={84} height={84} unoptimized />
          <div className="pf-main">
            <b className="pf-nm">{e.name ?? `가상 어르신 ${e.id}`}</b>
            <span className="pf-sub">{[e.age && `${e.age}세`, e.sex, e.dong].filter(Boolean).join(" · ")}</span>
            <div className="pf-stats">
              <div><b>{e.records.length}</b><small>전체 기록</small></div>
              <div><b>{inWeek}</b><small>이번 주</small></div>
              <div><b>{last?.date ?? "—"}</b><small>마지막</small></div>
            </div>
          </div>
          <div className="pf-foot">
            <span className={`badge ${e.group === "중점" ? "attn" : "gray"}`}>{e.group}돌봄군</span>
            {e.weekPlan && <span className="muted">안부확인 방문 주 {e.weekPlan.방문 ?? 0}회 · 전화 주 {e.weekPlan.전화 ?? 0}회</span>}
          </div>
        </section>

        {todosOf(e).length > 0 && (
          <div className="visit-todo"><b>다음 방문 때 확인할 것</b>
            <ul>{todosOf(e).map((t, i) => <li key={i}><span>{t.text}</span><small>{t.date} 기록{t.missed && <em className="missed"> · {t.missed}에 확인 못 함</em>}</small></li>)}</ul></div>
        )}
        <section className="stat-card">
          <div className="sc-h"><b>식사 통계</b><span>식사량을 말한 기록 최근 {ms.length}번</span></div>
          {usualLv && <div className="sc-usual"><i aria-hidden="true" /><span><b>평소: {usualLv}</b>{usualTx && <> · {usualTx}</>}</span></div>}
          {ms.length ? (
            <div className="sc-body">
              <div className="sc-nums">
                <div><small>소량</small><b className="lo">{cnt("소량")}<i>번</i></b></div>
                <div><small>보통</small><b>{cnt("보통")}<i>번</i></b></div>
                <div><small>많음</small><b className="hi">{cnt("많음")}<i>번</i></b></div>
              </div>
              <div key={e.id} className={`sc-bars ${allMeals.length > 5 ? "more" : ""}`} role="img" tabIndex={0}
                aria-label={`${usualLv ? `평소 ${usualLv}. ` : ""}식사량 기록: ${allMeals.map((x) => `${x.date} ${x.meal}`).join(", ")}`}
                ref={(el) => { if (el && !el.dataset.end) { el.scrollLeft = el.scrollWidth; el.dataset.end = "1"; } }}>
                {allMeals.map((x, i) => (
                  <div key={i} className={`sc-col ${x.meal === "소량" ? "lo" : x.meal === "많음" ? "hi" : ""} ${x.date === today.md ? "new" : ""}`}>
                    <span className="sc-v">{x.meal}</span>
                    <div className="sc-tw"><div className="sc-track"><i style={{ height: `${(H[x.meal!] / 3) * 100}%` }} /></div>{usualLv && <b className="sc-us" style={{ bottom: `${(H[usualLv] / 3) * 100}%` }} />}</div>
                    <span className="sc-d">{x.date}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : <div className="muted">식사량을 말한 기록이 아직 없어요</div>}
          {allMeals.length > 5 && <div className="sc-more">‹ 그래프를 옆으로 넘기면 지난 기록 {allMeals.length - 5}번을 볼 수 있어요</div>}
          {st >= 2 && <div><span className="badge attn">&ldquo;소량&rdquo; {st}번 연속</span></div>}
        </section>

        <section className="mcal-card" aria-label="기록 달력">
          <div className="mcal-h">
            <b>기록 달력</b>
            <button className="wk-nav" aria-label="지난달" disabled={month <= firstRecMonth} onClick={() => setCalMonth(month - 1)}>←</button>
            <span className="mcal-m">{yr}년 {month + 1}월</span>
            <button className="wk-nav" aria-label="다음 달" disabled={month >= tdy.getMonth()} onClick={() => setCalMonth(month + 1)}>→</button>
          </div>
          <div className="mcal-g">
            {"월화수목금토일".split("").map((w) => <span key={w} className="mcal-w">{w}</span>)}
            {Array.from({ length: lead }, (_, i) => <span key={`b${i}`} />)}
            {Array.from({ length: days }, (_, i) => {
              const d = i + 1, md = `${month + 1}/${d}`, rec = recDays.get(md), future = new Date(yr, month, d) > tdy;
              return (
                <button key={md} disabled={future} aria-pressed={md === pickMd} aria-label={`${md}${rec ? " 기록 있음" : ""}`}
                  className={`${md === pickMd ? "on" : ""} ${md === today.md ? "today" : ""} ${rec ? "has" : ""}`} onClick={() => setCalPick(md)}>
                  {d}{rec && <i className={rec.lo ? "lo" : ""} />}
                </button>
              );
            })}
          </div>
          <div className="mcal-lg muted"><i /> 기록 있는 날 <i className="lo" /> 식사 소량</div>
        </section>

        <div className="sec-h">{pickMd} 기록 <span>{dayRecs.length ? `${dayRecs.length}건` : "기록 없음"}</span></div>
        {dayRecs.length ? dayRecs.map((r, i) => (
          <div key={i} className={`field day-rec ${r.date === today.md ? "new" : ""}`}>
            <div className="meta">{r.way && <span className="badge gray">{r.way}</span>}{r.time && <span className="badge gray">{r.time}</span>}{r.meal && <span className={`badge ${r.meal === "소량" ? "attn" : "gray"}`}>식사 {r.meal}</span>}</div>
            <p className="memo-txt">{r.text || "메모 없이 남긴 기록이에요"}</p>
          </div>
        )) : <div className="field muted">이 날은 기록이 없어요. 점이 있는 날을 눌러 보세요.</div>}
        <div className="muted">기록을 저장하면 전담복지사의 &ldquo;오늘의 목록&rdquo;이 이 어르신만 바로 다시 계산돼요.</div>
      </div>
      <div className="foot">
        <button className="btn" onClick={() => setScr(histBack)}>{histBack === "elders" ? "어르신 목록" : "방문 기록"}</button>
        <button className="btn pri" style={{ flex: 1.4 }} onClick={() => pick(e.id, "record")}>{callAgain(e) ? "다시 연락하고 기록하기" : done(e) ? "기록 하나 더 남기기" : "오늘 기록 남기기"}</button>
      </div>
    </div>
  );
  }

  if (!res) return null;
  const asks = res.ask ?? [];
  const askedItems = asks.map((a) => a.항목);

  /* ---------- 3. 이유 묻기 — 질문 여러 개를 한 화면에, 맨 아래 버튼 하나 (12/11 은혜 결정) ---------- */
  const reasonBtns = (a: 되묻기) => {
    const x = ansOf(a.항목);
    return (
      <>
        <div className="opts multi" role="group" aria-label={`${a.항목} 이유 고르기`}>
          {(a.버튼 ?? []).map((b) => {
            const on = x.picks.includes(b);
            return (
              <button key={b} aria-pressed={on} className={`${b === 모름 ? "alt" : ""} ${on ? "on" : ""}`} onClick={() => toggle(b, a)}>
                <span className="ck" aria-hidden="true">{on ? "✓" : ""}</span>{b}{a.한마디_더?.[b] && <small className="more-tag">한마디 더</small>}
              </button>
            );
          })}
          {a.직접_말하기 && <button className={`direct ${x.direct ? "on" : ""}`} onClick={() => setAnsOf(a.항목, (y) => ({ ...y, direct: !y.direct }))}>{sp.supported ? "직접 말하기 🎤" : "직접 쓰기 ✏️"}</button>}
        </div>
        {x.direct && (
          <div className="field direct-box">
            <label className="lab" htmlFor={`rs-${a.항목}`}>어르신이 하신 말씀</label>
            {micSmall((add) => setAnsOf(a.항목, (y) => ({ ...y, text: add(y.text) })))}
            <textarea id={`rs-${a.항목}`} value={x.text} onChange={(ev) => setAnsOf(a.항목, (y) => ({ ...y, text: ev.target.value }))} placeholder="예: 요즘 잠이 안 온다고 하세요" />
            <div className="muted">직접 말한 내용은 그대로 저장돼요. 급한 일이면 다음 화면에서 긴급을 직접 골라 주세요</div>
          </div>
        )}
      </>
    );
  };
  if (scr === "ask" && asks.length) {
    const left = asks.filter((a) => !answered(a)).length;
    return (
      <div className="cg-shell cg-glass record-shell reason-shell">
        {appbar(`이유 묻기 · ${label(e)}`, () => setScr("record"))}
        {prog(1)}
        <div className="body">
          <div className="quote">메모: &ldquo;{res.rec.메모}&rdquo;</div>
          <div className="muted ask-guide">{asks.length}가지를 여쭤봐요 · 다 고른 뒤 맨 아래 버튼을 눌러요</div>
          {sp.error && <div className="srmsg" role="status">{sp.error}</div>}
          {asks.map((a, i) => {
            const x = ansOf(a.항목);
            return (
              <section key={a.항목} className={`ask-item ${answered(a) ? "done" : ""}`} aria-label={`${i + 1}. ${a.항목}`}>
                <div className="askq"><span className="ai-av">{i + 1}</span><div><div className="bub">{a.질문}</div>
                  <div className="muted ask-meta">{a.항목}{a.종류 === "이유" ? ` · ${a.여러_개_선택 ? "여러 개 골라도 돼요" : "하나만 골라요"}` : " · 지난 이유 확인"}</div>
                  {a.종류 === "같나요" && a.지난_이유_원문 && <div className="ev">지난번 말씀 · &ldquo;{a.지난_이유_원문}&rdquo;</div>}</div></div>
                {a.종류 === "같나요" ? (
                  <>
                    <div className="seg sm same">
                      <button className={x.same === true ? "on" : ""} onClick={() => setAnsOf(a.항목, (y) => ({ ...y, same: true }))}>네, 같아요</button>
                      <button className={x.same === false ? "on" : ""} onClick={() => setAnsOf(a.항목, (y) => ({ ...y, same: false }))}>아니에요, 달라요</button>
                    </div>
                    {x.same === false && (a.버튼?.length ? reasonBtns(a) : <div className="muted">이유 버튼이 오지 않았어요. 직접 말하기로 남겨 주세요</div>)}
                  </>
                ) : reasonBtns(a)}
              </section>
            );
          })}
        </div>
        <div className="foot">
          <button className="btn pri" disabled={left > 0 || micBusy} onClick={() => askDone(asks)}>{left ? `${left}개 더 골라 주세요` : "다 골랐어요 → 저장 전 확인"}</button>
        </div>
      </div>
    );
  }

  /* ---------- 3-1. 한마디 더 ([아프대요] [돈이 부족해 보여요]) ---------- */
  if (scr === "more" && moreQ.length) {
    const { 항목, b, q } = moreQ[0];
    return (
      <div className="cg-shell cg-glass record-shell reason-shell followup-shell">
        {appbar(`한마디 더 · ${label(e)}`, () => setScr("ask"))}
        {prog(1)}
        <div className="body">
          <div className="askq followup-question"><span className="ai-av">AI</span><div><div className="bub">{q}</div>
            <div className="muted ask-meta">{항목} · [{b}]를 골라서 한 번 더 여쭤요 · 급한 일일 수 있어서요</div></div></div>
          {sp.supported && <div className="followup-recorder">{micBig(setMoreText)}</div>}
          <div className="srmsg" role="status">{sp.error}</div>
          {retryBtn}
          <div className="field">
            <label className="lab" htmlFor="moreTxt">어르신이 하신 말씀</label>
            <textarea id="moreTxt" value={moreText} onChange={(ev) => setMoreText(ev.target.value)} placeholder={b === "아프대요" ? "예: 어제부터 배가 아파서 일어나지도 못하신대요" : "예: 며칠째 반찬이 없대요"} />
          </div>
          <div className="muted ask-guide">건너뛰면 [{b}]만 저장하고 긴급으로는 올리지 않아요.</div>
        </div>
        <div className="foot">
          <button className="btn" disabled={micBusy} onClick={() => moreNext(true)}>건너뛰기</button>
          <button className="btn pri" style={{ flex: 1.4 }} disabled={!moreText.trim() || micBusy} onClick={() => moreNext(false)}>다음</button>
        </div>
      </div>
    );
  }

  /* ---------- 4. 저장 전 확인 ---------- */
  /* ---------- 4. 업무일지 확인 (혜림 12/14 · 은혜 12/15 서식 제10호 모양): 저장한 뒤 AI가 쓴 오늘 치 한 줄을 서식 모양으로 봐요 ---------- */
  if (scr === "log" && res) {
    const setLog = (t: string) => { setRes({ ...res, log: t }); setLogs((l) => l.map((x) => (x.id === e.id && x.date === today.iso ? { ...x, text: t } : x))); };
    // 서식 제10호 칸: 서비스명은 AI가 메모에서 채운 것. 시작·종료시간은 여기서 고칠 수 있어요 (은혜 12/15)
    const cell = (k: string) => { const v = res.fields[k]?.값; return Array.isArray(v) ? v.join(", ") : typeof v === "string" ? v : ""; };
    const st = cell("시작시간"), en = cell("종료시간");
    const setTime = (k: string, v: string) => { setSaveErr(""); setRes({ ...res, fields: { ...res.fields, [k]: { 값: hm(v) } } }); };
    const mins = isHm(st) && isHm(en) && toMin(en) > toMin(st) ? `${toMin(en) - toMin(st)}분` : "";
    const dirty = keptOf(res.fields, res.log) !== saved?.kept;
    const wrong = (st && !isHm(st)) || (en && !isHm(en)) ? "시간은 09:30처럼 숫자 네 개로 적어 주세요."
      : isHm(st) && isHm(en) && toMin(en) <= toMin(st) ? "종료시간이 시작시간보다 늦어야 해요." : !res.log.trim() ? "업무내용이 비어 있어요." : "";
    const keep = async () => {
      if (wrong) { setSaveErr(wrong); return; }
      setBusy(true); setSaveErr("");
      try {
        await memoApi.updateLog(saved?.id, { text: res.log.trim(), start: st, end: en });
        setSaved((s) => s && { ...s, kept: keptOf(res.fields, res.log) });
        setLogs((l) => l.map((x) => (x.id === e.id && x.date === today.iso ? { ...x, text: res.log.trim(), start: st, end: en } : x)));
      }
      catch (err) { setSaveErr(`저장하지 못했어요. ${err instanceof Error ? err.message + " " : ""}고친 내용은 이 화면에 남아 있어요.`); }
      finally { setBusy(false); }
    };
    return (
      <div className="cg-shell">
        {appbar(`업무일지 확인 · ${label(e)}`)}
        {prog(3, !asks.length)}
        <div className="body tint">
          <div className="ok"><IconCheck /><span>기록을 저장했어요{saved?.em ? " · 긴급이에요. 전담복지사에게 바로 전화해 주세요" : ""}</span></div>
          <div className="f10">
            <div className="f10-no">&lt;서식 제10호&gt; 노인맞춤돌봄서비스 제공지</div>
            <div className="f10-title">{+today.iso.slice(5, 7)}월 대상자별 서비스제공결과</div>
            <dl className="f10-who">
              <dt>대상자명</dt><dd>{e.name ?? `가상 어르신 ${e.id}`}</dd>
              <dt>생년월일</dt><dd>—</dd>
              <dt>성별</dt><dd>{e.sex ?? "—"}</dd>
              <dt>주소</dt><dd>{[e.gu, e.dong].filter(Boolean).join(" ") || "—"}</dd>
            </dl>
            {/* 휴대폰은 좁아서 업무내용 칸만 아래 줄로 내렸어요 (서식에서는 맨 오른쪽 칸이에요) */}
            <table className="f10-t">
              <thead><tr><th>연번</th><th>일자</th><th>서비스명</th><th>시작시간</th><th>종료시간</th><th>소요시간</th></tr></thead>
              <tbody>
                <tr><td>1</td><td>{today.md}<small>{res.rec.방식}</small></td><td>{cell("서비스명")}</td>
                  <td><input className="f10-time" aria-label="시작시간" inputMode="numeric" placeholder="00:00" value={st} onChange={(ev) => setTime("시작시간", ev.target.value)} /></td>
                  <td><input className="f10-time" aria-label="종료시간" inputMode="numeric" placeholder="00:00" value={en} onChange={(ev) => setTime("종료시간", ev.target.value)} /></td>
                  <td>{mins}</td></tr>
                <tr><th colSpan={6} className="f10-logh">업무내용 <span className="ai">AI 작성</span></th></tr>
                {/* 위: AI가 쓴 한 줄 요약(고칠 수 있음) · 아래: 생활지원사가 남긴 메모 원문(그대로) — 은혜 12/15 */}
                <tr><td colSpan={6} className="f10-log">
                  <div className="f10-cap">한 줄 요약</div>
                  <textarea aria-label="업무내용 한 줄 요약" value={res.log} onChange={(ev) => setLog(ev.target.value)} />
                  <div className="f10-cap">메모 원문</div>
                  <p className="f10-memo">{res.rec.메모}</p></td></tr>
              </tbody>
            </table>
          </div>
          {toMin(en) - toMin(st) > 180 && <div className="srmsg" role="status"><b>소요시간이 3시간이 넘어요.</b> 종료시간은 메모를 남긴 시각이에요. 실제로 끝난 시간으로 고쳐 주세요.</div>}
          <div className="muted">업무내용은 AI가 오늘 메모로 썼어요. 종료시간은 메모를 남긴 시각이에요 (메모에서 시간을 말했으면 그 시간). 시작시간을 넣으면 소요시간이 계산돼요. 시간과 업무내용은 눌러서 고칠 수 있어요.</div>
          <div className="muted">정부 시스템을 대체하지 않아요. 고친 뒤 [고친 내용 저장]을 눌러야 기록이 바뀌어요. 메인의 &ldquo;업무일지 작성하기&rdquo;에서 한 달 치를 볼 수 있어요.</div>
        </div>
        <div className="foot">
          {footErr}
          {dirty
            ? <button className="btn pri" disabled={busy} onClick={keep}>{busy ? "저장하는 중…" : "고친 내용 저장"}</button>
            : <button className="btn pri" onClick={() => setScr("complete")}>완료</button>}
        </div>
      </div>
    );
  }

  if (scr === "complete") {
    return (
      <div className="cg-shell cg-glass complete-shell">
        {appbar("기록 완료", () => setScr("list"))}
        <div className="body complete-body">
          <div className="complete-visual" aria-hidden="true">
            <Image className="complete-bot" src="/ai-bot-still.webp" alt="" width={128} height={128} unoptimized />
            <div className="complete-splash">
              <i /><i /><i /><i /><i /><i /><i /><i />
            </div>
            <span className="complete-check" ref={completionCheck}><IconCheck /></span>
          </div>
          <h1>기록을 완료하였어요!</h1>
          <p>{label(e)}의 {res.rec.방식} 기록을 저장했어요.</p>
        </div>
        <div className="foot">
          <button className="btn" onClick={() => { setHistBack("list"); setScr("history"); }}>기록 보기</button>
          <button className="btn pri" onClick={() => setScr("list")}>방문 기록으로</button>
        </div>
      </div>
    );
  }

  if (scr === "confirm") {
    const r = res.rec;
    const ems = r.체크해야할점.filter((c) => c.긴급.length);
    const shown = (Object.entries(r.상태) as [상태항목, 기록["상태"][상태항목]][]).filter(([, v]) => v.값 !== "언급 없음");
    const hidden = Object.keys(r.상태).length - shown.length;
    // 식사량을 "괜찮다"로 고치면 달라진 점의 "식사량 나빠짐"도 같이 빠져요. 다시 걱정되는 값으로 바꾸면 돌아와요
    const setMeal = (k: "양" | "끼니", v: 양값 | 끼니값) => setRec((x) => {
      const 식사량 = { ...x.식사량, [k]: { ...x.식사량[k], 값: v } }, bad = 식사량.양.값 === "소량" || 식사량.끼니.값 === "거름";
      if (bad === (x.식사량.양.값 === "소량" || x.식사량.끼니.값 === "거름")) return { ...x, 식사량 }; // 걱정되는 값인지가 안 바뀌면 그대로 둬요
      const isBad = (c: (typeof x.변화한점)[number]) => c.항목 === "식사량" && c.방향 === "나빠짐", has = x.변화한점.filter(isBad);
      if (has.length) mealBad.current = has;
      return { ...x, 식사량, 변화한점: bad ? (has.length ? x.변화한점 : [...mealBad.current, ...x.변화한점]) : x.변화한점.filter((c) => !isBad(c)) };
    });
    const setState = (k: 상태항목, v: 상태값) => setRec((x) => ({ ...x, 상태: { ...x.상태, [k]: { ...x.상태[k], 값: v } } }));
    const cf = (b?: boolean) => b ? <span className="badge cf" title="AI가 댄 근거가 메모에 없어요">확인 필요</span> : null;
    const chk = (c: 체크, i: number) => {
      const 확인안됨 = c.할_일.includes("확인 안 됨");
      const cls = c.긴급.length ? "em" : c.신호 ? "sig" : c.소식 ? "news" : 확인안됨 ? "miss" : "";
      return (
        <div key={i} className={`chk ${cls}`}>
          <div className="chk-top">
            {c.긴급.map((t) => <span key={t} className="tag-em"><IconWarn />긴급 · {t}</span>)}
            {!!c.직접_표시?.length && <span className="tag-direct">직접 고름</span>}
            {c.신호 && <span className="tag-sig">신호 · {c.신호}</span>}
            {c.소식 && <span className="tag-news">소식 · {c.소식}</span>}
            <span className="chk-item">{c.항목}</span>
            {cf(c.확인필요)}
            <span className={`cg-who ${c.누가 === "전담복지사 보고" ? "report" : ""}`}>{c.누가}</span>
          </div>
          <b>{c.할_일}</b>
          {c.근거 && <span className="ev">근거 · &ldquo;{c.근거}&rdquo;</span>}
          {c.비교한_기록 && <span className="ev">비교한 기록 · {c.비교한_기록}</span>}
        </div>
      );
    };
    return (
      <div className="cg-shell">
        {appbar(`저장 · ${label(e)}`, () => setScr(asks.length ? "ask" : "record"))}
        {prog(2, !asks.length)}
        <div className="body tint">
          {res.hints.map((u) => (
            <div key={u} className="hint-q" role="alert">
              <b><IconWarn /> 메모에 &lsquo;{u}&rsquo;와 관련된 말이 있어요. 긴급한 일인가요?</b>
              <span>AI가 놓쳤을 수 있어서 여쭤봐요. 답해야 저장할 수 있어요.</span>
              <div className="fail-acts">
                <button className="btn sm danger" onClick={() => answerHint(u, true)}>네, 긴급이에요</button>
                <button className="btn sm" onClick={() => answerHint(u, false)}>아니에요</button>
              </div>
            </div>
          ))}
          {ems.length > 0 && (
            <div className="cg-em-alert" role="alert">
              <b><IconWarn /> 긴급으로 분류됐어요 · {[...new Set(ems.flatMap((c) => c.긴급))].join(", ")}</b>
              <span>119·112 신고와 기관 유선 보고는 직접 해 주세요. 저장하면 전담복지사 화면의 긴급 칸에 올라가요. 급하면 전화를 먼저 해 주세요.</span>
              <span className="muted-w">AI는 표시만 해요. 실제로 급한지는 사람이 판단해요.</span>
            </div>
          )}
          <div className="hint"><IconWhy /><span>AI가 정리한 결과예요. 식사량·상태 값은 여기서 고칠 수 있어요. 업무일지는 저장한 다음 단계에서 봐요.{LIVE && " “확인 필요”는 AI가 댄 근거가 메모에 없다는 뜻이에요. 먼저 봐 주세요."}</span></div>
          {res.issues.length > 0 && <details className="demo"><summary>AI 답에서 뺀 것 {res.issues.length}개 (자동 검사)</summary><ul className="issues">{res.issues.map((x, i) => <li key={i}>{x}</li>)}</ul></details>}

          <div className="sec-h">메모</div>
          <div className="field">
            <div className="meta"><span className="badge gray">{r.방식}</span>{r.방식 === "전화" && <span className="badge gray">통화 상대 · {r.통화_상대}</span>}</div>
            <p className="memo-txt">{r.메모}</p>
          </div>

          <div className="sec-h">식사량</div>
          <div className="field">
            <div className="kv"><span>한 끼 양</span><div className="chips">{(["소량", "보통", "많음", "언급 없음"] as 양값[]).map((m) => <button key={m} className={`chip sm ${r.식사량.양.값 === m ? "on" : ""}`} onClick={() => setMeal("양", m)}>{m}</button>)}</div></div>
            {r.식사량.양.근거 && <div className="ev">근거 · &ldquo;{r.식사량.양.근거}&rdquo; {cf(r.식사량.양.확인필요)}</div>}
            <div className="kv"><span>끼니</span><div className="chips">{(["거름", "거르지 않음", "언급 없음"] as 끼니값[]).map((m) => <button key={m} className={`chip sm ${r.식사량.끼니.값 === m ? "on" : ""}`} onClick={() => setMeal("끼니", m)}>{m}</button>)}</div></div>
            {r.식사량.끼니.근거 && <div className="ev">근거 · &ldquo;{r.식사량.끼니.근거}&rdquo; {cf(r.식사량.끼니.확인필요)}</div>}
          </div>

          <div className="sec-h">상태 <span>메모에 나온 것만 · 10개 중 {shown.length}개</span></div>
          <div className="field">
            {shown.length ? shown.map(([k, v]) => (
              <div key={k} className="st-row">
                <div className="st-name">{k}{v.낙상 && v.낙상.값 !== "언급 없음" && <span className="badge gray">낙상 · {v.낙상.값}</span>}{cf(v.확인필요)}</div>
                <div className="chips">{(["양호", "주의", "나쁨"] as 상태값[]).map((s) => <button key={s} className={`chip sm ${v.값 === s ? "on" : ""} ${s === "나쁨" ? "bad" : ""}`} onClick={() => setState(k, s)}>{s}</button>)}</div>
                {v.근거 && <div className="ev">근거 · &ldquo;{v.근거}&rdquo;</div>}
              </div>
            )) : <div className="muted">메모에 상태 이야기가 없어요.</div>}
            {hidden > 0 && <div className="muted st-hidden">언급 없는 항목 {hidden}개는 접어 뒀어요</div>}
          </div>

          <div className="sec-h">변화한 점 <span>평소·지난 기록과 비교 · 보기만</span></div>
          <div className="field">
            {r.변화한점.length ? r.변화한점.map((v, i) => (
              <div key={i} className="chg">
                <div className="chg-top"><b>{v.항목}</b>
                  <span className={`dir ${v.방향 === "나빠짐" ? "down" : v.방향 === "좋아짐" ? "up" : ""}`}>{v.방향 === "나빠짐" ? "▼" : v.방향 === "좋아짐" ? "▲" : "◆"} {v.방향}</span>
                  <span className="badge gray">{v.지난_방문과_비교}</span>{cf(v.확인필요)}</div>
                <div>{v.내용}</div>
                {v.지난 && <div className="ev">지난 기록 · {v.지난}</div>}
                <div className="reasons">이유 {v.이유.map((x) => <span key={x} className={`rs ${x === "모름" ? "unk" : ""} ${askedItems.includes(v.항목) ? "new" : ""}`}>{x}</span>)}</div>
                {v.이유_원문 && <div className="ev">말씀 · &ldquo;{v.이유_원문}&rdquo;</div>}
              </div>
            )) : <div className="muted">평소와 달라진 점이 없어요.</div>}
          </div>

          <div className="sec-h">긴급 직접 고르기 <span>AI가 놓친 긴급이 있으면 골라요 · 따로 버튼은 없어요</span></div>
          <div className="field">
            <div className="chips direct-em" role="group" aria-label="긴급 직접 고르기">
              {직접_고를_긴급.map((k) => {
                const mine = r.체크해야할점.some((c) => c.직접_표시?.includes(k));
                const yes = !mine && saidYes.includes(k), ai = !mine && !yes && r.체크해야할점.some((c) => c.긴급.includes(k));
                return <button key={k} className={`chip sm ${mine || yes || ai ? "on" : ""} ${mine || yes ? "mine" : ""}`} disabled={ai} title={ai ? "AI가 이미 붙였어요" : mine || yes ? "다시 누르면 빼요" : "긴급으로 표시해요"} onClick={() => yes ? undoHint(k) : toggleDirect(k)}>{k}{ai ? " · AI" : ""}</button>;
              })}
            </div>
            <div className="muted" style={{ marginTop: 6 }}>고르면 전담복지사 화면에 &ldquo;생활지원사 직접 표시&rdquo;로 떠요. 119·112 신고와 유선 보고는 직접 해 주세요.</div>
          </div>

          <div className="sec-h">체크해야 할 점 <span>보기만</span></div>
          <div className="field chks">
            {r.체크해야할점.length ? r.체크해야할점.map(chk) : <div className="muted">따로 챙길 일이 없어요.</div>}
          </div>

          <div className="muted">저장하면 다음 단계에서 AI가 만든 업무일지 초안을 확인해요.</div>
          {res.hints.length > 0 && <div className="srmsg">맨 위의 긴급 확인에 답하면 저장할 수 있어요.</div>}
        </div>
        <div className="foot">
          {footErr}
          <button className="btn pri" style={{ flex: 1 }} disabled={busy || res.hints.length > 0} onClick={save}>{busy ? "저장하는 중…" : saveErr ? "다시 저장" : "저장하고 업무일지 보기"}</button>
        </div>
      </div>
    );
  }
  return null;
}
