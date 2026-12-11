"use client";
// 생활지원사 화면 (휴대폰). 시연 데모 v4의 흐름을 옮겼어요:
// 담당 어르신 목록 → 메모 남기기(말하기·글) → (필요할 때) 이유 묻기 → 저장 전 확인(태그·업무일지) → 기록 보기
import Link from "next/link";
import { useEffect, useState } from "react";
import "../screens.css";
import * as api from "@/lib/api";
import { DEMO_TODAY, SAMPLES, doneToday, draftWorklog, lastRecord, lowStreak, memos } from "@/lib/mock";
import type { Elder, Meal, MemoResult } from "@/lib/types";
import { useSpeech } from "@/lib/useSpeech";
import { IconBack, IconCheck, IconGo, IconMic, IconStop, IconWhy } from "@/components/icons";

type Screen = "list" | "record" | "loading" | "ask" | "confirm" | "history";
type Draft = MemoResult & { reason: string | null; log: string; logEdited: boolean };
const PROG = ["메모", "이유 묻기", "확인·저장"];

export default function CaregiverApp() {
  const [elders, setElders] = useState<Elder[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [scr, setScr] = useState<Screen>("list");
  const [who, setWho] = useState<string | null>(null);
  const [memo, setMemo] = useState("");
  const [res, setRes] = useState<Draft | null>(null);
  const [direct, setDirect] = useState(false);
  const [reasonDraft, setReasonDraft] = useState("");
  const [saved, setSaved] = useState<{ em: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [failMsg, setFailMsg] = useState("");
  const sp = useSpeech();

  const load = () => api.getElders().then((x) => { setElders(x); setLoadError(false); }).catch(() => setLoadError(true));
  useEffect(() => { load(); }, []);
  useEffect(() => { sp.stop(); window.scrollTo(0, 0); }, [scr]); // eslint-disable-line react-hooks/exhaustive-deps

  const e = elders?.find((x) => x.id === who) ?? null;

  /* ---- 동작 ---- */
  const pick = (id: string) => {
    const el = elders!.find((x) => x.id === id)!;
    setWho(id); setSaved(null); setMemo(""); setRes(null); setFailMsg("");
    setScr(doneToday(el) ? "history" : "record");
  };
  const analyze = async () => {
    setScr("loading"); setFailMsg(""); setDirect(false); setReasonDraft("");
    try {
      const r = await api.analyzeMemo(who!, memo.trim());
      const d: Draft = { ...r, reason: null, log: r.worklog, logEdited: false };
      setRes(d); setScr(r.ask ? "ask" : "confirm");
    } catch {
      setFailMsg("메모를 정리하지 못했어요. 메모는 그대로 있어요. 잠시 뒤에 다시 해 주세요."); setScr("record");
    }
  };
  const chooseReason = (reason: string) => {
    setRes((r) => r && { ...r, reason, logEdited: false });
    setDirect(false); setScr("confirm");
  };
  const patch = (p: Partial<Draft>) => setRes((r) => r && { ...r, ...p });
  const patchTag = (k: keyof MemoResult["tags"], v: string | Meal | null) => setRes((r) => r && { ...r, tags: { ...r.tags, [k]: v } });
  const log = res ? (res.logEdited ? res.log : draftWorklog(res.tags, res.reason)) : "";
  const save = async () => {
    if (!res || !who) return;
    setBusy(true); setFailMsg("");
    try {
      const out = await api.saveRecord({ elderId: who, text: res.text.trim(), reason: res.reason, tags: res.tags, worklog: log, emergency: res.emergency });
      setElders((list) => list!.map((x) => (x.id === who ? out.elder : x)));
      setSaved({ em: Boolean(out.emergency) }); setScr("history");
    } catch {
      setFailMsg("저장하지 못했어요. 쓴 내용은 이 화면에 남아 있어요.");
    } finally { setBusy(false); }
  };
  const copy = async (t: string, btn: HTMLButtonElement) => {
    try { await navigator.clipboard.writeText(t); btn.textContent = "복사했어요"; } catch { btn.textContent = "복사 안 됨"; }
  };

  /* ---- 화면 조각 ---- */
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
          onClick={() => (sp.listening ? sp.stop() : sp.start(base, onText))}>{sp.listening ? <IconStop /> : <IconMic />}</button>
        <div className="micl">{sp.listening ? "듣고 있어요 · 눌러서 멈추기" : "눌러서 말하기"}</div>
      </div>
      <div className="timer num"><span>{Math.floor(sp.seconds / 60)}:{String(sp.seconds % 60).padStart(2, "0")}</span> <span className="of">/ 0:30</span></div>
      <div className="bar"><i style={{ width: `${Math.min(100, (sp.seconds / 30) * 100)}%` }} /></div>
    </>
  );

  /* ---- 불러오기 상태 (상태 화면 v1 S7·S8) ---- */
  if (loadError) return (
    <div className="cg-shell"><div className="body tint">
      <div className="srmsg">어르신 목록을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</div>
      <button className="btn pri" onClick={load}>다시 불러오기</button>
    </div></div>
  );
  if (!elders) return <div className="cg-shell"><div className="body tint"><div className="loading"><div className="spin" /><span className="muted">어르신 목록을 불러오고 있어요</span></div></div></div>;

  /* ---- 1. 목록 ---- */
  if (scr === "list") {
    const n = elders.filter(doneToday).length;
    return (
      <div className="cg-shell">
        <div className="body tint">
          <div className="hello">
            <div className="d">{DEMO_TODAY.label} · 가상 날짜</div>
            <div className="h">어르신을 골라<br />오늘 방문 기록을 남겨요</div>
            <div className="p"><span>오늘 기록</span><span>{n} / {elders.length}명</span></div>
            <div className="pb"><i style={{ width: `${(n / elders.length) * 100}%` }} /></div>
            <div className="src">데모는 {elders.length}명 · 실제는 평균 약 15명 (사업안내 76·78쪽)</div>
          </div>
          <div className="lab" style={{ margin: "4px 2px -4px" }}>담당 어르신</div>
          {elders.length === 0 && <div className="field"><b>아직 담당 어르신이 없어요</b><div className="muted">배정이 끝나면 이 목록에 보여요.</div></div>}
          {elders.map((x) => {
            const d = doneToday(x);
            const last = lastRecord(x);
            return (
              <button key={x.id} className={`row ${d ? "done" : ""}`} onClick={() => pick(x.id)}>
                <span className="av">{x.id}</span>
                <span className="tx"><span className="nm">가상 어르신 {x.id}</span><span className="muted">{last ? `${last.date} 기록 · 식사 ${last.meal ?? "—"}` : "아직 기록이 없어요"}</span></span>
                {d ? <span className="badge ok">✓ 오늘</span> : <span className="go">기록 <IconGo /></span>}
              </button>
            );
          })}
          <p className="muted">시연용이에요. 어르신과 기록은 모두 가상이고, AI 결과는 미리 정한 예시예요.</p>
        </div>
      </div>
    );
  }
  if (!e) return null;

  /* ---- 2. 메모 남기기 ---- */
  if (scr === "record") return (
    <div className="cg-shell">
      {appbar(`가상 어르신 ${e.id}`, () => setScr("list"))}
      {prog(0)}
      <div className="body">
        {e.records.length ? (
          <div className="alert"><small>방문 전 알림 · 예시 · 어느 화면에 둘지 미정 (5-4)</small><b>{e.lastNote}</b></div>
        ) : (
          <div className="box record-state first-visit"><b>첫 방문 기록이에요</b><span>오늘 기록부터 차곡차곡 남아요.</span></div>
        )}
        <div className="prompt">방문을 마쳤으면 오늘 본 것을 {sp.supported ? "말하거나 " : ""}적어 주세요</div>
        {micBig(memo, setMemo)}
        <div className="srmsg" role="status">{failMsg || sp.error}</div>
        <div>
          <label className="lab" htmlFor="memo">메모{sp.supported ? " · 말한 내용이 여기에 적혀요" : ""}</label>
          <textarea id="memo" value={memo} onChange={(ev) => setMemo(ev.target.value)} placeholder="예: 점심은 반 정도 드셨어요..." />
          <div className="muted" style={{ marginTop: 4 }}>키보드의 마이크 버튼으로 말하거나 직접 써도 돼요</div>
        </div>
        <details className="demo">
          <summary>데모용 예시 메모 넣기</summary>
          <div className="samples">
            {SAMPLES.map((s) => (
              <button key={s.text} className={memo === s.text ? "on" : ""} onClick={() => setMemo(s.text)}>
                <i /><span>&ldquo;{s.text}&rdquo;{s.ask && <> <span className="badge brand">이유 묻기 나옴</span></>}{s.emergency && <> <span className="badge attn">긴급 예시</span></>}</span>
              </button>
            ))}
          </div>
        </details>
      </div>
      <div className="foot"><button className="btn pri" disabled={!memo.trim()} onClick={analyze}>메모 끝내기 → 정리</button></div>
    </div>
  );

  /* ---- 정리 중 ---- */
  if (scr === "loading") return (
    <div className="cg-shell">
      {appbar(`가상 어르신 ${e.id}`)}
      {prog(0)}
      <div className="body"><div className="loading"><div className="spin" /><b>AI가 메모를 정리하고 있어요</b>
        <div className="lsteps"><span>글 → 태그</span>›<span>업무일지 초안</span></div>
        <span className="muted">{api.USE_MOCK ? "시연용 예시 결과예요" : "보통 몇 초면 끝나요"}</span></div></div>
    </div>
  );

  if (!res) return null;

  /* ---- 3. 이유 묻기 ---- */
  if (scr === "ask" && res.ask) return (
    <div className="cg-shell">
      {appbar(`이유 묻기 · 어르신 ${e.id}`, () => setScr("record"))}
      {prog(1)}
      <div className="body tint">
        <div className="askq"><span className="ai-av">AI</span><div><div className="bub">{res.ask.question}</div><div className="muted" style={{ marginTop: 5 }}>질문과 버튼은 AI가 정해요 (예시)</div></div></div>
        <div className="quote">메모: &ldquo;{res.text}&rdquo;</div>
        <div className="opts">
          {res.ask.options.map((o) => <button key={o} className={`${o === "모르겠어요" ? "alt" : ""} ${res.reason === o ? "on" : ""}`} onClick={() => chooseReason(o)}>{o}</button>)}
          <button className={`direct ${direct ? "on" : ""}`} onClick={() => setDirect(true)}>{sp.supported ? "직접 말하기 🎤" : "직접 쓰기 ✏️"}</button>
        </div>
        {direct && (
          <div className="field direct-box">
            <label className="lab" htmlFor="reasonTxt">어르신이 하신 말씀</label>
            {sp.supported && (
              <div className="microw">
                <button className={`mic sm ${sp.listening ? "recording" : ""}`} aria-label={sp.listening ? "말하기 멈추기" : "말하기 시작"}
                  onClick={() => (sp.listening ? sp.stop() : sp.start(reasonDraft, setReasonDraft))}>{sp.listening ? <IconStop /> : <IconMic />}</button>
                <div className="micl">{sp.listening ? "듣고 있어요 · 눌러서 멈추기" : "눌러서 말하기"}</div>
              </div>
            )}
            <div className="srmsg" role="status">{sp.error}</div>
            <textarea id="reasonTxt" value={reasonDraft} onChange={(ev) => setReasonDraft(ev.target.value)} placeholder="예: 틀니가 맞지 않는대요" />
          </div>
        )}
        <div className="alert"><small>미정 · 신은혜에게 확인 중</small>하나만 고를지 여러 개 고를지 / 고른 이유가 어느 태그에 들어갈지</div>
      </div>
      {direct && <div className="foot"><button className="btn pri" disabled={!reasonDraft.trim()} onClick={() => chooseReason(reasonDraft.trim())}>다음 → 확인</button></div>}
    </div>
  );

  /* ---- 4. 저장 전 확인 ---- */
  if (scr === "confirm") {
    const fld = (k: "state" | "change" | "check", cls: string, name: string, note: string) => (
      <div className="field"><div className={`cat ${cls}`}><i />{name}</div>
        <label className="slot edit"><small>{note} · 고칠 수 있어요</small>
          <input className="tx" value={res.tags[k]} onChange={(ev) => patchTag(k, ev.target.value)} aria-label={name} /></label></div>
    );
    return (
      <div className="cg-shell">
        {appbar(`저장 전 확인 · 어르신 ${e.id}`, () => setScr(res.ask ? "ask" : "record"))}
        {prog(2, !res.ask)}
        <div className="body tint">
          {res.emergency && (
            <div className="srmsg" style={{ fontSize: 13.5 }}>
              <b>긴급으로 분류됐어요 · {res.emergency.type}</b><br />119·112 신고와 기관 유선 보고는 직접 해 주세요. 저장하면 전담복지사 화면 맨 위에 바로 떠요.{" "}
              <span className="badge asm">가정 · 긴급 분류는 A 확인 필요</span>
            </div>
          )}
          <div className="hint"><IconWhy /><span>AI가 정리한 결과예요. 틀린 곳은 고친 뒤 저장해 주세요.</span></div>
          <div className="sec-h">메모</div>
          <div className="field"><textarea id="memo" aria-label="메모 내용" value={res.text} onChange={(ev) => patch({ text: ev.target.value })} /></div>
          <div className="sec-h">태그 <span>태그 구조 공유 기다림 (신은혜)</span></div>
          <div className="field"><div className="cat meal"><i />식사량</div>
            <div className="chips">{(["소량", "보통", "많음"] as Meal[]).map((m) => <button key={m} className={`chip ${res.tags.meal === m ? "on" : ""} ${m === "소량" ? "attn" : ""}`} onClick={() => patchTag("meal", m)}>{m}</button>)}</div>
            <div className="muted" style={{ marginTop: 6 }}>{res.tags.meal ? "소량/보통/많음은 팀 예시 (5-1)" : "메모에 식사 이야기가 없어요. 알면 골라 주세요"}</div></div>
          {res.ask && (
            <div className="field"><div className="cat why-c"><i />이유 (방금 고른 것)</div>
              <label className="slot edit"><small>어느 태그에 들어갈지 미정 · 고칠 수 있어요</small>
                <input className="tx" value={res.reason ?? ""} onChange={(ev) => patch({ reason: ev.target.value })} aria-label="이유" /></label></div>
          )}
          {fld("state", "state", "상태", "소분류 미정 · 예시")}
          {fld("change", "change", "변화한 점", "형식 미정 · 예시")}
          {fld("check", "check", "체크해야 할 점", "형식 미정 · 예시")}
          <div className="sec-h">업무일지 초안 <span>서식 제10호 서비스 제공지</span></div>
          <table className="f"><tbody>
            <tr><td>대상자</td><td>가상 어르신 {e.id}</td></tr>
            <tr><td>일자</td><td>{DEMO_TODAY.iso}</td></tr>
            <tr><td>서비스명</td><td><span className="slot" style={{ display: "block" }}><small>어떻게 채울지 미정</small>—</span></td></tr>
            <tr><td>시작·종료·소요</td><td><span className="slot" style={{ display: "block" }}><small>입력 방법 미정</small>—</span></td></tr>
            <tr><td>업무내용 <span className="ai">AI 초안</span></td><td>
              <textarea aria-label="업무내용 초안" value={log} onChange={(ev) => patch({ log: ev.target.value, logEdited: true })} />
              <div className="muted">{res.logEdited ? "직접 고친 내용이에요" : "태그를 고치면 초안도 따라 바뀌어요"}</div></td></tr>
          </tbody></table>
          <div className="muted">정부 시스템을 대체하지 않아요. 초안은 복사해서 쓰는 용도예요.</div>
          {failMsg && <div className="srmsg" role="alert">{failMsg}</div>}
        </div>
        <div className="foot">
          <button className="btn" onClick={(ev) => copy(log, ev.currentTarget)}>업무일지 복사</button>
          <button className="btn pri" style={{ flex: 1.4 }} disabled={busy || !res.text.trim()} onClick={save}>{busy ? "저장하는 중…" : failMsg ? "다시 저장" : "저장"}</button>
        </div>
      </div>
    );
  }

  /* ---- 5. 기록 보기 ---- */
  const rs = e.records.slice(-4), st = lowStreak(e);
  return (
    <div className="cg-shell">
      {appbar(`어르신 ${e.id} · 기록`, () => setScr("list"))}
      <div className="body tint">
        {saved && <div className="ok"><IconCheck /><span>저장했어요 · 전담복지사 화면의 어르신 기록에 바로 쌓여요{saved.em && <><br />긴급은 전담복지사 화면 맨 위에 바로 떴어요</>}</span></div>}
        <div className="field"><div className="cat meal"><i />최근 식사량</div>
          <div className="week">{rs.map((r, i) => <div key={i} className={`${r.meal === "소량" ? "lo" : ""} ${r.date === DEMO_TODAY.md ? "new" : ""}`}>{r.date}<b>{r.meal ?? "—"}</b></div>)}</div>
          {st >= 2 && <div style={{ marginTop: 8 }}><span className="badge attn">&ldquo;소량&rdquo; {st}주 연속</span></div>}</div>
        <div className="field"><div className="lab">메모 기록</div>
          <div className="tl">{memos(e).slice().reverse().map((m, i) => <div key={i} className={m.date === DEMO_TODAY.md ? "new" : ""}><b>{m.date}</b>{m.text}</div>)}</div></div>
        <div className="muted">전담복지사의 &ldquo;오늘의 목록&rdquo;은 매일 아침 한 번 만들어져요. 오늘 기록은 내일 목록에 반영돼요.</div>
      </div>
      <div className="foot">
        <button className="btn" onClick={() => setScr("list")}>목록으로</button>
        <Link className="btn pri" style={{ flex: 1.6, textDecoration: "none" }} href="/social-worker">전담복지사 화면 →</Link>
      </div>
    </div>
  );
}
