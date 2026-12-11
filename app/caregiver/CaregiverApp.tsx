"use client";
// 생활지원사 화면 (휴대폰)
// 담당 어르신 목록 → 방식(방문/전화) + 메모 (또는 [못 만났어요]) → (되묻기가 있을 때) 이유 묻기 → (필요하면) 한마디 더 → 저장 전 확인 → 기록 보기
// 결과 모양: 신은혜 「API 결과 JSON 예시.md」 임시본 (12/11) → lib/memoTypes.ts
// 혜림 답 (12/11): 확인 후 저장 / 식사량·상태 값과 업무일지만 고침 / 긴급일 때만 제13호 4칸 / 제10호 서비스명·시간은 빈자리
// 진짜 연결 (12/11): .env.local 에 NEXT_PUBLIC_CAREGIVER_LIVE=true → 재훈 음성 에이전트 (녹음→Deepgram, 태그→제미나이, 저장→D1/records). lib/memoApi.ts
import Link from "next/link";
import { useEffect, useState } from "react";
import "../screens.css";
import "./caregiver.css";
import * as api from "@/lib/api";
import * as memoApi from "@/lib/memoApi";
import { DEMO_TODAY, lastRecord, lowStreak, memos } from "@/lib/mock";
import { 예시메모 } from "@/lib/mockMemo";
import { 못만남_보기 } from "@/lib/memoTypes";
import type { Elder } from "@/lib/types";
import type { 기록, 끼니값, 되묻기, 방식, 상태값, 상태항목, 양값, 체크, 긴급추가 } from "@/lib/memoTypes";
import { useRecorder } from "@/lib/useRecorder";
import { useSpeech } from "@/lib/useSpeech";
import { urgentRow, urgentWords } from "@/lib/voiceLink";
import { IconBack, IconCheck, IconGo, IconMic, IconStop, IconWarn, IconWhy } from "@/components/icons";

type Screen = "list" | "record" | "loading" | "ask" | "more" | "confirm" | "history";
// hints: 메모에 위험한 낱말이 있어 사람에게 물어볼 긴급 종류 / notUrgent: 사람이 "아니에요"라고 한 것 / issues: AI 답에서 뺀 것
type Draft = { rec: 기록; ask: 되묻기 | null; log: string; hints: string[]; notUrgent: string[]; issues: string[]; hintFrom: Record<string, string> }; // hintFrom: 그 낱말이 나온 말 (없으면 메모)
type Saved = { em: boolean; where?: "DB" | "파일" | "데모"; unsaved?: string[]; missed?: string; again?: string; memoOnly?: boolean };
const PROG = ["방식·메모", "이유 묻기", "확인·저장"];
const 모름 = "모르겠어요";
const 빈긴급: 긴급추가 = { 발생_시각: "", 발견_시각: "", 최초_발견자: "", 장소: "" };
const plus1h = () => { const d = new Date(Date.now() + 3600_000); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`; };
const LIVE = memoApi.LIVE;
/** 시연에서 로그인한 생활지원사 (가상). 해나 달서구 더미데이터는 생활지원사 1명이 어르신 15명을 맡아요 */
const DEMO_WORKER = "W-01";
/** 화면에 쓰는 어르신 이름: 가명이 있으면 "배끝분 어르신", 없으면 "가상 어르신 E-001" */
const label = (x: Elder) => (x.name ? `${x.name} 어르신` : `가상 어르신 ${x.id}`);
/** 오늘: 진짜 연결이면 실제 날짜, 시연이면 가상 날짜 (12/11) */
const getToday = () => {
  if (!LIVE) return DEMO_TODAY;
  const d = new Date(), iso = memoApi.todayIso();
  return { iso, md: memoApi.md(iso), label: `${d.getMonth() + 1}월 ${d.getDate()}일 (${"일월화수목금토"[d.getDay()]})` };
};

export default function CaregiverApp() {
  const [elders, setElders] = useState<Elder[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [scr, setScr] = useState<Screen>("list");
  const [who, setWho] = useState<string | null>(null);
  const [way, setWay] = useState<방식 | null>(null);
  const [memo, setMemo] = useState("");
  const [missedOpen, setMissedOpen] = useState(false);
  const [missedPick, setMissedPick] = useState("");
  const [fail, setFail] = useState<{ 종류: string; 안내: string } | null>(null);
  const [res, setRes] = useState<Draft | null>(null);
  const [picks, setPicks] = useState<string[]>([]);
  const [direct, setDirect] = useState(false);
  const [directText, setDirectText] = useState("");
  const [moreQ, setMoreQ] = useState<string[]>([]);
  const [moreText, setMoreText] = useState("");
  const [emx, setEmx] = useState<긴급추가>(빈긴급);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [againAt, setAgainAt] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [saveErr, setSaveErr] = useState("");
  // 말하기: 시연은 크롬 음성 인식, 진짜 연결은 녹음 → 재훈 /api/transcribe (Deepgram)
  const speech = useSpeech();
  const recorder = useRecorder();
  const sp = LIVE ? recorder : { ...speech, sending: false, unsure: [] as string[] };
  // 실제 날짜는 어르신 목록을 받은 뒤에 읽어요 (미리 만들어 둔 화면에 날짜가 굳지 않게)
  const [today, setToday] = useState(DEMO_TODAY);
  const done = (x: Elder) => lastRecord(x)?.date === today.md;

  const load = () => (LIVE ? memoApi.listElders() : api.getElders().then((all) => all.filter((x) => x.worker === DEMO_WORKER)))
    .then((x) => { if (LIVE) setToday(getToday()); setElders(x); setLoadError(""); })
    .catch((err) => setLoadError(LIVE && err instanceof Error ? err.message : "어르신 목록을 불러오지 못했어요. 인터넷 연결을 확인해 주세요."));
  useEffect(() => { load(); }, []);
  useEffect(() => { sp.stop(); window.scrollTo(0, 0); }, [scr]); // eslint-disable-line react-hooks/exhaustive-deps

  const e = elders?.find((x) => x.id === who) ?? null;

  /* ---------- 동작 ---------- */
  const pick = (id: string) => {
    const el = elders!.find((x) => x.id === id)!;
    setWho(id); setSaved(null); setMemo(""); setWay(null); setRes(null); setFail(null); setMissedOpen(false); setMissedPick(""); setSaveErr(""); sp.setError("");
    setScr(done(el) && !againAt[id] ? "history" : "record");
  };
  const applyElder = (out: { elder: Elder }) => setElders((list) => list!.map((x) => (x.id === who ? out.elder : x)));

  const analyze = async () => {
    if (!way || !e) return;
    setScr("loading"); setFail(null); setPicks([]); setDirect(false); setDirectText(""); setMoreQ([]); setMoreText(""); setEmx(빈긴급); setSaveErr("");
    try {
      const r = await memoApi.analyze({ 사례번호: e.id, 일자: today.iso, 방식: way, 메모: memo.trim() }, e.worker);
      if (!r.성공) { setFail(r.오류); setScr("record"); return; }
      setRes({ rec: r.기록, ask: r.되묻기, log: r.업무일지_초안.업무내용, hints: r.긴급_확인, notUrgent: [], issues: r.뺀것, hintFrom: {} });
      setScr(r.되묻기 ? "ask" : "confirm");
    } catch {
      setFail({ 종류: "AI 응답 오류", 안내: "메모를 정리하지 못했어요. 메모는 그대로 있어요." }); setScr("record");
    }
  };

  // 이유 버튼: 여러 개 가능, "모르겠어요"는 다른 버튼과 같이 못 눌러요
  const toggle = (b: string, ask: 되묻기) => setPicks((p) => {
    if (b === 모름) return p.includes(모름) ? [] : [모름];
    const rest = p.filter((x) => x !== 모름);
    if (!ask.여러_개_선택) return rest.includes(b) ? [] : [b];
    return rest.includes(b) ? rest.filter((x) => x !== b) : [...rest, b];
  });
  const setRec = (f: (r: 기록) => 기록) => setRes((d) => d && { ...d, rec: f(d.rec) });
  const setReason = (항목: string, 이유: string[], 원문?: string) =>
    setRec((r) => ({ ...r, 변화한점: r.변화한점.map((v) => v.항목 !== 항목 ? v : { ...v, 이유, ...(원문 ? { 이유_원문: 원문 } : {}) }) }));
  const addOriginal = (항목: string, 말: string) =>
    setRec((r) => ({ ...r, 변화한점: r.변화한점.map((v) => v.항목 !== 항목 ? v : { ...v, 이유_원문: v.이유_원문 && v.이유_원문 !== 말 ? `${v.이유_원문} / ${말}` : 말 }) }));

  // 직접 말한 내용에 위험한 낱말이 있으면 저장 전 확인에서 "긴급한 일인가요?"를 물어요 (재훈 findUrgentWords · 판단은 사람이)
  const finishAsk = (spoken: string[]) => {
    const said = spoken.filter(Boolean).join(" ");
    if (said) setRes((d) => {
      if (!d) return d;
      const more = urgentWords(said, [...d.hints, ...d.notUrgent, ...d.rec.체크해야할점.flatMap((c) => c.긴급)]);
      return more.length ? { ...d, hints: [...d.hints, ...more], hintFrom: { ...d.hintFrom, ...Object.fromEntries(more.map((k) => [k, said])) } } : d;
    });
    setScr("confirm");
  };
  const askDone = (ask: 되묻기) => {
    const d = directText.trim();
    const 이유 = [...picks.map((p) => (p === 모름 ? "모름" : p)), ...(d ? ["기타"] : [])];
    setReason(ask.항목, 이유.length ? 이유 : ["모름"], d || undefined);
    const q = picks.filter((p) => ask.한마디_더[p]);
    if (q.length) { setMoreQ(q); setMoreText(""); setScr("more"); return; }
    finishAsk([d]);
  };
  const moreNext = (ask: 되묻기, skip: boolean) => {
    const t = moreText.trim();
    if (!skip && t) addOriginal(ask.항목, t);
    const rest = moreQ.slice(1);
    const spokenSoFar = [directText.trim(), ...(skip ? [] : [t])];
    setMoreText("");
    if (rest.length) { setMoreQ(rest); return; }
    finishAsk(spokenSoFar);
  };
  // 긴급 확인 답하기: 네 → 체크해야 할 점에 긴급 줄을 더해요 / 아니에요 → 저장할 때 "긴급 아님 확인"으로 남겨요
  const answerHint = (kind: string, yes: boolean) => setRes((d) => d && {
    ...d,
    hints: d.hints.filter((h) => h !== kind),
    ...(yes ? { rec: { ...d.rec, 체크해야할점: [urgentRow(kind, d.hintFrom[kind] ?? d.rec.메모), ...d.rec.체크해야할점] } } : { notUrgent: [...d.notUrgent, kind] }),
  });

  const save = async () => {
    if (!res || !e || res.hints.length) return;
    setBusy(true); setSaveErr("");
    try {
      const em = res.rec.체크해야할점.some((c) => c.긴급.length);
      const out = await memoApi.save(e, res.rec, res.log, res.ask?.항목 ?? null, em ? emx : null, res.notUrgent);
      applyElder(out);
      setAgainAt((a) => { const n = { ...a }; delete n[e.id]; return n; });
      setSaved({ em, where: out.where, unsaved: out.unsaved }); setScr("history");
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
      setSaved({ em: false, where: out.where, missed: `${way} · ${missedPick}`, again: at }); setScr("history");
    } catch (err) { setSaveErr(`저장하지 못했어요. ${LIVE && err instanceof Error ? err.message + " " : ""}다시 눌러 주세요.`); } finally { setBusy(false); }
  };
  const saveMemoOnly = async () => {
    if (!e || !way || !memo.trim()) return;
    setBusy(true);
    try { const out = await memoApi.saveMemoOnly(e, today.iso, way, memo); applyElder(out); setSaved({ em: false, where: out.where, memoOnly: true }); setScr("history"); }
    catch (err) { setSaveErr(`저장하지 못했어요. ${LIVE && err instanceof Error ? err.message + " " : ""}메모는 그대로 있어요.`); } finally { setBusy(false); }
  };
  const copy = async (t: string, btn: HTMLButtonElement) => {
    try { await navigator.clipboard.writeText(t); btn.textContent = "복사했어요"; } catch { btn.textContent = "복사 안 됨"; }
  };

  /* ---------- 화면 조각 ---------- */
  const appbar = (title: string, back?: () => void) => (
    <div className="appbar">
      {back && <button className="back" onClick={back} aria-label="뒤로"><IconBack /></button>}
      <span className="ttl">{title}</span>
    </div>
  );
  const prog = (at: number, skipAsk?: boolean) => (
    <div className="prog" aria-label="진행 단계">
      {PROG.map((p, i) => {
        const sk = i === 1 && skipAsk && at > 1;
        return <div key={p} className={sk ? "skip" : i < at ? "done" : i === at ? "now" : ""}>{sk ? "이유 (필요 없음)" : p}</div>;
      })}
    </div>
  );
  const micBig = (base: string, onText: (t: string) => void) => !sp.supported ? null : (
    <>
      <div className="micwrap">
        <button className={`mic ${sp.listening ? "recording" : ""}`} aria-label={sp.listening ? "말하기 멈추기" : "말하기 시작"}
          disabled={sp.sending} onClick={() => (sp.listening ? sp.stop() : sp.start(base, onText))}>{sp.listening ? <IconStop /> : <IconMic />}</button>
        <div className="micl">{sp.sending ? "글로 바꾸는 중…" : sp.listening ? `듣고 있어요 · 눌러서 멈추기${LIVE ? " (멈추면 글로 바꿔요)" : ""}` : "눌러서 말하기"}</div>
      </div>
      <div className="timer num"><span>{Math.floor(sp.seconds / 60)}:{String(sp.seconds % 60).padStart(2, "0")}</span> <span className="of">/ 0:30</span></div>
      <div className="bar"><i style={{ width: `${Math.min(100, (sp.seconds / 30) * 100)}%` }} /></div>
    </>
  );
  const micSmall = (base: string, onText: (t: string) => void) => !sp.supported ? null : (
    <div className="microw">
      <button className={`mic sm ${sp.listening ? "recording" : ""}`} aria-label={sp.listening ? "말하기 멈추기" : "말하기 시작"}
        disabled={sp.sending} onClick={() => (sp.listening ? sp.stop() : sp.start(base, onText))}>{sp.listening ? <IconStop /> : <IconMic />}</button>
      <div className="micl">{sp.sending ? "글로 바꾸는 중…" : sp.listening ? "듣고 있어요 · 눌러서 멈추기" : "눌러서 말하기"}</div>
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
  if (scr === "list") {
    const n = elders.filter((x) => done(x) && !againAt[x.id]).length;
    return (
      <div className="cg-shell">
        <div className="body tint">
          <div className="hello">
            <div className="d">{today.label}{LIVE ? " · 음성 에이전트 연결됨" : " · 가상 날짜"}</div>
            <div className="h">어르신을 골라<br />오늘 기록을 남겨요</div>
            <div className="p"><span>오늘 기록</span><span>{n} / {elders.length}명</span></div>
            <div className="pb"><i style={{ width: `${(n / elders.length) * 100}%` }} /></div>
            <div className="src">{LIVE ? "가상 어르신 · 재훈 음성 에이전트 DB/견본" : `가상 생활지원사 ${DEMO_WORKER} 담당 ${elders.length}명 (해나 달서구 더미데이터)`} · 실제는 평균 약 15명 (사업안내 76·78쪽)</div>
          </div>
          <div className="lab" style={{ margin: "4px 2px -4px" }}>담당 어르신</div>
          {elders.length === 0 && <div className="field"><b>아직 담당 어르신이 없어요</b><div className="muted">배정이 끝나면 이 목록에 보여요.</div></div>}
          {elders.map((x) => {
            const d = done(x), last = lastRecord(x), again = againAt[x.id];
            return (
              <button key={x.id} className={`row ${d && !again ? "done" : ""}`} onClick={() => pick(x.id)}>
                <span className="av">{x.id.slice(-3)}</span>
                <span className="tx"><span className="nm">{x.name ? `${x.name} · ${x.id}` : `가상 어르신 ${x.id}`}</span><span className="muted">{last ? `${last.date} 기록 · 식사 ${last.meal ?? "—"}` : "아직 기록이 없어요"}</span></span>
                {again ? <span className="badge again">다시 연락 {again}</span> : d ? <span className="badge ok">✓ 오늘</span> : <span className="go">기록 <IconGo /></span>}
              </button>
            );
          })}
          <p className="muted">{LIVE ? "어르신은 모두 가상이에요. 말하기는 Deepgram, 정리는 제미나이가 해요. 저장 전에 꼭 확인해 주세요." : "시연용이에요. 어르신과 기록은 모두 가상이고, AI 결과는 미리 정한 예시예요."}</p>
        </div>
      </div>
    );
  }
  if (!e) return null;

  /* ---------- 2. 방식 + 메모 (또는 못 만났어요) ---------- */
  if (scr === "record") return (
    <div className="cg-shell">
      {appbar(label(e), () => setScr("list"))}
      {prog(0)}
      <div className="body">
        {againAt[e.id] && <div className="again-box"><b>{againAt[e.id]}쯤 다시 연락해 주세요</b><span>지난번에 못 만났어요. 이번 결과도 따로 기록돼요.</span></div>}
        {e.records.length ? e.lastNote && (
          <div className="alert"><small>방문 전 알림 · 예시 · 넣을지·어디에 둘지 미정 (5-4, 채은)</small><b>{e.lastNote}</b></div>
        ) : (
          <div className="box record-state first-visit"><b>첫 방문 기록이에요</b><span>오늘 기록부터 차곡차곡 남아요.</span></div>
        )}

        <div>
          <div className="lab">어떻게 만나셨어요?</div>
          <div className="seg" role="radiogroup" aria-label="방식">
            {(["방문", "전화"] as 방식[]).map((w) => (
              <button key={w} role="radio" aria-checked={way === w} className={way === w ? "on" : ""} onClick={() => { setWay(w); setMissedPick(""); }}>{w === "방문" ? "🏠 방문" : "📞 전화"}</button>
            ))}
          </div>
          {!way && <div className="muted" style={{ marginTop: 4 }}>먼저 방문인지 전화인지 골라 주세요</div>}
        </div>

        {missedOpen ? (
          <div className="missed" id="missed">
            <div className="lab">못 만났어요 · 어떤 경우인가요?</div>
            {!way ? <div className="muted">위에서 방문인지 전화인지 먼저 골라 주세요</div> : (
              <div className="opts one">
                {못만남_보기[way].map((m) => <button key={m} className={missedPick === m ? "on" : ""} onClick={() => setMissedPick(m)}>{m}</button>)}
              </div>
            )}
            <div className="muted">메모 없이 저장해요. AI는 부르지 않아요. 1시간 뒤 다시 연락하라고 목록에 표시돼요.</div>
            {saveErr && <div className="srmsg" role="alert">{saveErr}</div>}
          </div>
        ) : (
          <>
            <div className="prompt">{way === "전화" ? "전화를 마쳤으면" : "방문을 마쳤으면"} 오늘 들은 것·본 것을 {sp.supported ? "말하거나 " : ""}적어 주세요</div>
            {micBig(memo, setMemo)}
            <div className="srmsg" role="status">{sp.error}</div>
            {fail && (
              <div className="fail-box" role="alert">
                <b>{fail.종류 === "메모 없음" ? "메모가 비어 있어요" : "AI가 정리하지 못했어요"}</b>
                <span>{fail.안내}</span>
                <div className="fail-acts">
                  <button className="btn sm" onClick={analyze} disabled={!memo.trim()}>다시 정리하기</button>
                  {fail.종류 !== "메모 없음" && <button className="btn sm pri" onClick={saveMemoOnly} disabled={busy || !memo.trim()}>메모만 저장</button>}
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
              <summary>{LIVE ? "시험용 메모 넣기" : "데모용 예시 메모 넣기"}</summary>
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
          </>
        )}
      </div>
      <div className="foot">
        {missedOpen ? (
          <>
            <button className="btn" onClick={() => { setMissedOpen(false); setMissedPick(""); setSaveErr(""); }}>메모 남기기로</button>
            <button className="btn pri" style={{ flex: 1.4 }} disabled={!way || !missedPick || busy} onClick={saveMissed}>{busy ? "저장하는 중…" : "메모 없이 저장"}</button>
          </>
        ) : (
          <>
            <button className="btn" onClick={() => { setMissedOpen(true); setFail(null); }}>못 만났어요</button>
            <button className="btn pri" style={{ flex: 1.4 }} disabled={!memo.trim() || !way} onClick={analyze}>메모 끝내기 → 정리</button>
          </>
        )}
      </div>
    </div>
  );

  /* ---------- 정리 중 ---------- */
  if (scr === "loading") return (
    <div className="cg-shell">
      {appbar(label(e))}
      {prog(0)}
      <div className="body"><div className="loading"><div className="spin" />
        <b>AI가 메모를 정리하고 있어요</b>
        <div className="lsteps"><span>글 → 태그</span>›<span>업무일지 초안</span></div>
        <span className="muted">{LIVE ? "보통 몇 초면 끝나요 · 제미나이" : "시연용 예시 결과예요"}</span></div></div>
    </div>
  );

  /* ---------- 5. 기록 보기 ---------- */
  if (scr === "history") {
  const rs = e.records.slice(-4), st = lowStreak(e);
  return (
    <div className="cg-shell">
      {appbar(`${label(e)} · 기록`, () => setScr("list"))}
      <div className="body tint">
        {saved?.missed ? (
          <div className="again-box"><b>못 만났어요 · {saved.missed}</b><span>{saved.again}쯤(1시간 뒤) 다시 연락해 주세요. 다시 한 결과도 따로 기록돼요. <small>(알림은 아직 없어요 · 목록에 표시만 해요)</small></span></div>
        ) : saved && (
          <div className="ok"><IconCheck /><span>{saved.memoOnly ? "메모만 저장했어요 · AI 정리는 나중에 해요" : "저장했어요"}
            {saved.where === "데모" ? <> · 전담복지사 화면의 어르신 기록에 바로 쌓여요{saved.em && <><br />긴급은 전담복지사 화면 맨 위에 바로 떴어요</>}</>
              : saved.where === "DB" ? <> · 팀 DB(방문기록)에 들어갔어요{saved.em && <><br />긴급이에요. 전담복지사에게 바로 전화해 주세요</>}</>
              : <> · 내 컴퓨터 records 폴더에 저장했어요 (팀 DB 연결 전){saved.em && <><br />긴급이에요. 전담복지사에게 바로 전화해 주세요</>}</>}</span></div>
        )}
        {!!saved?.unsaved?.length && <div className="srmsg">DB에 넣을 칸이 없어서 저장하지 못한 것: <b>{saved.unsaved.join(", ")}</b></div>}
        <div className="field"><div className="cat meal"><i />최근 식사량</div>
          <div className="week">{rs.map((x, i) => <div key={i} className={`${x.meal === "소량" ? "lo" : ""} ${x.date === today.md ? "new" : ""}`}>{x.date}<b>{x.meal ?? "—"}</b></div>)}</div>
          {st >= 2 && <div style={{ marginTop: 8 }}><span className="badge attn">&ldquo;소량&rdquo; {st}번 연속</span></div>}</div>
        <div className="field"><div className="lab">메모 기록</div>
          <div className="tl">{memos(e).slice().reverse().map((m, i) => <div key={i} className={m.date === today.md ? "new" : ""}><b>{m.date}</b>{m.text}</div>)}</div></div>
        <div className="muted">전담복지사의 &ldquo;오늘의 목록&rdquo;은 매일 아침 한 번 만들어져요. 오늘 기록은 내일 목록에 반영돼요.</div>
      </div>
      <div className="foot">
        <button className="btn" onClick={() => setScr("list")}>목록으로</button>
        <Link className="btn pri" style={{ flex: 1.6, textDecoration: "none" }} href="/social-worker">전담복지사 화면 →</Link>
      </div>
    </div>
  );
  }

  if (!res) return null;
  const ask = res.ask;

  /* ---------- 3. 이유 묻기 (여러 개 선택 + 완료) ---------- */
  if (scr === "ask" && ask) return (
    <div className="cg-shell">
      {appbar(`이유 묻기 · ${label(e)}`, () => setScr("record"))}
      {prog(1)}
      <div className="body tint">
        <div className="askq"><span className="ai-av">AI</span><div><div className="bub">{ask.질문}</div>
          <div className="muted" style={{ marginTop: 5 }}>{ask.항목} · {ask.여러_개_선택 ? "여러 개 골라도 돼요" : "하나만 골라요"}</div></div></div>
        <div className="quote">메모: &ldquo;{res.rec.메모}&rdquo;</div>
        <div className="opts multi" role="group" aria-label="이유 고르기">
          {ask.버튼.map((b) => {
            const on = picks.includes(b);
            return (
              <button key={b} aria-pressed={on} className={`${b === 모름 ? "alt" : ""} ${on ? "on" : ""}`} onClick={() => toggle(b, ask)}>
                <span className="ck" aria-hidden="true">{on ? "✓" : ""}</span>{b}{ask.한마디_더[b] && <small className="more-tag">한마디 더</small>}
              </button>
            );
          })}
          {ask.직접_말하기 && <button className={`direct ${direct ? "on" : ""}`} onClick={() => setDirect(!direct)}>{sp.supported ? "직접 말하기 🎤" : "직접 쓰기 ✏️"}</button>}
        </div>
        {direct && (
          <div className="field direct-box">
            <label className="lab" htmlFor="reasonTxt">어르신이 하신 말씀</label>
            {micSmall(directText, setDirectText)}
            <div className="srmsg" role="status">{sp.error}</div>
            <textarea id="reasonTxt" value={directText} onChange={(ev) => setDirectText(ev.target.value)} placeholder="예: 요즘 잠이 안 온다고 하세요" />
            <div className="muted">직접 말한 내용은 AI가 한 번 더 읽어서 급한 일인지 확인해요</div>
          </div>
        )}
      </div>
      <div className="foot">
        <button className="btn pri" disabled={!picks.length && !directText.trim()} onClick={() => askDone(ask)}>
          {picks.length || directText.trim() ? `완료${picks.length > 1 ? ` (${picks.length}개)` : ""}` : "이유를 골라 주세요"}
        </button>
      </div>
    </div>
  );

  /* ---------- 3-1. 한마디 더 ([아프대요] [돈이 부족해 보여요]) ---------- */
  if (scr === "more" && ask && moreQ.length) {
    const b = moreQ[0];
    return (
      <div className="cg-shell">
        {appbar(`한마디 더 · ${label(e)}`, () => setScr("ask"))}
        {prog(1)}
        <div className="body tint">
          <div className="askq"><span className="ai-av">AI</span><div><div className="bub">{ask.한마디_더[b]}</div>
            <div className="muted" style={{ marginTop: 5 }}>[{b}]를 골라서 한 번 더 여쭤요 · 급한 일일 수 있어서요</div></div></div>
          {micBig(moreText, setMoreText)}
          <div className="srmsg" role="status">{sp.error}</div>
          <div className="field">
            <label className="lab" htmlFor="moreTxt">어르신이 하신 말씀</label>
            <textarea id="moreTxt" value={moreText} onChange={(ev) => setMoreText(ev.target.value)} placeholder={b === "아프대요" ? "예: 어제부터 배가 아파서 일어나지도 못하신대요" : "예: 며칠째 반찬이 없대요"} />
          </div>
          <div className="muted">건너뛰면 [{b}]만 저장하고 긴급으로는 올리지 않아요.</div>
        </div>
        <div className="foot">
          <button className="btn" onClick={() => moreNext(ask, true)}>건너뛰기</button>
          <button className="btn pri" style={{ flex: 1.4 }} disabled={!moreText.trim()} onClick={() => moreNext(ask, false)}>다음</button>
        </div>
      </div>
    );
  }

  /* ---------- 4. 저장 전 확인 ---------- */
  if (scr === "confirm") {
    const r = res.rec;
    const ems = r.체크해야할점.filter((c) => c.긴급.length);
    const shown = (Object.entries(r.상태) as [상태항목, 기록["상태"][상태항목]][]).filter(([, v]) => v.값 !== "언급 없음");
    const hidden = Object.keys(r.상태).length - shown.length;
    const setMeal = (k: "양" | "끼니", v: 양값 | 끼니값) => setRec((x) => ({ ...x, 식사량: { ...x.식사량, [k]: { ...x.식사량[k], 값: v } } }));
    const setState = (k: 상태항목, v: 상태값) => setRec((x) => ({ ...x, 상태: { ...x.상태, [k]: { ...x.상태[k], 값: v } } }));
    const cf = (b?: boolean) => b ? <span className="badge cf" title="AI가 댄 근거가 메모에 없어요">확인 필요</span> : null;
    const chk = (c: 체크, i: number) => {
      const 확인안됨 = c.할_일.includes("확인 안 됨");
      const cls = c.긴급.length ? "em" : c.신호 ? "sig" : c.소식 ? "news" : 확인안됨 ? "miss" : "";
      return (
        <div key={i} className={`chk ${cls}`}>
          <div className="chk-top">
            {c.긴급.map((t) => <span key={t} className="tag-em"><IconWarn />긴급 · {t}</span>)}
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
        {appbar(`저장 전 확인 · ${label(e)}`, () => setScr(ask ? "ask" : "record"))}
        {prog(2, !ask)}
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
              <span>119·112 신고와 기관 유선 보고는 직접 해 주세요. 저장하면 전담복지사 화면 맨 위에 바로 떠요.</span>
              <span className="muted-w">AI는 표시만 해요. 실제로 급한지는 사람이 판단해요.</span>
            </div>
          )}
          {ems.length > 0 && (
            <div className="field em-extra">
              <div className="lab">알고 있으면 적어 주세요 <span className="muted">· 전담복지사의 제13호 보고에 들어가요 · 비워도 저장돼요</span></div>
              <div className="em-grid">
                <label>발생 시각<input type="time" value={emx.발생_시각} onChange={(ev) => setEmx({ ...emx, 발생_시각: ev.target.value })} /></label>
                <label>발견 시각<input type="time" value={emx.발견_시각} onChange={(ev) => setEmx({ ...emx, 발견_시각: ev.target.value })} /></label>
                <label className="wide">최초 발견자<input value={emx.최초_발견자} maxLength={30} placeholder="예: 생활지원사, 이웃, 보호자" onChange={(ev) => setEmx({ ...emx, 최초_발견자: ev.target.value })} /></label>
              </div>
              <div className="lab" style={{ marginTop: 8 }}>장소</div>
              <div className="seg sm">{(["집 안", "집 밖"] as const).map((p) => <button key={p} className={emx.장소 === p ? "on" : ""} onClick={() => setEmx({ ...emx, 장소: emx.장소 === p ? "" : p })}>{p}</button>)}</div>
            </div>
          )}
          <div className="hint"><IconWhy /><span>AI가 정리한 결과예요. 식사량·상태 값과 업무일지는 고칠 수 있어요.{LIVE && " “확인 필요”는 AI가 댄 근거가 메모에 없다는 뜻이에요. 먼저 봐 주세요."}</span></div>
          {res.issues.length > 0 && <details className="demo"><summary>AI 답에서 뺀 것 {res.issues.length}개 (자동 검사)</summary><ul className="issues">{res.issues.map((x, i) => <li key={i}>{x}</li>)}</ul></details>}

          <div className="sec-h">메모</div>
          <div className="field">
            <div className="meta"><span className="badge gray">{r.방식}</span><span className="badge gray">통화 상대 · {r.통화_상대}</span></div>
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
                <div className="reasons">이유 {v.이유.map((x) => <span key={x} className={`rs ${x === "모름" ? "unk" : ""} ${ask?.항목 === v.항목 ? "new" : ""}`}>{x}</span>)}</div>
                {v.이유_원문 && <div className="ev">말씀 · &ldquo;{v.이유_원문}&rdquo;</div>}
              </div>
            )) : <div className="muted">평소와 달라진 점이 없어요.</div>}
          </div>

          <div className="sec-h">체크해야 할 점 <span>보기만</span></div>
          <div className="field chks">
            {r.체크해야할점.length ? r.체크해야할점.map(chk) : <div className="muted">따로 챙길 일이 없어요.</div>}
          </div>

          <div className="sec-h">업무일지 초안 <span>서식 제10호 서비스 제공지</span></div>
          <table className="f"><tbody>
            <tr><td>대상자</td><td>{e.name ? `${e.name} · ${e.id}` : `가상 어르신 ${e.id}`}</td></tr>
            <tr><td>일자</td><td>{today.iso} · {r.방식}</td></tr>
            <tr><td>서비스명</td><td><span className="slot" style={{ display: "block" }}><small>화면에서 받을지 미정</small>—</span></td></tr>
            <tr><td>시작·종료·소요</td><td><span className="slot" style={{ display: "block" }}><small>화면에서 받을지 미정</small>—</span></td></tr>
            <tr><td>업무내용 <span className="ai">AI 초안</span></td><td>
              <textarea aria-label="업무내용 초안" value={res.log} onChange={(ev) => setRes({ ...res, log: ev.target.value })} /></td></tr>
          </tbody></table>
          <div className="muted">정부 시스템을 대체하지 않아요. 초안은 복사해서 쓰는 용도예요.</div>
          {res.hints.length > 0 && <div className="srmsg">맨 위의 긴급 확인에 답하면 저장할 수 있어요.</div>}
          {saveErr && <div className="srmsg" role="alert">{saveErr}</div>}
        </div>
        <div className="foot">
          <button className="btn" onClick={(ev) => copy(res.log, ev.currentTarget)}>업무일지 복사</button>
          <button className="btn pri" style={{ flex: 1.4 }} disabled={busy || res.hints.length > 0} onClick={save}>{busy ? "저장하는 중…" : saveErr ? "다시 저장" : "저장"}</button>
        </div>
      </div>
    );
  }
  return null;
}
