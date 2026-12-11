"use client";
// 전담복지사 화면 (PC). 시연 데모 v4를 옮겼어요. 기준: 정채은(B) 요구사항 버전 1 (12/10)
// A 긴급 칸 / B 오늘의 목록 / C 기록 끊긴 분 / D 어르신 상세 / F 연계 추천 / G 사례 일정 / E 주간 요약 / 제13호 초안
import { useEffect, useState } from "react";
import "../screens.css";
import * as api from "@/lib/api";
import {
  CASES, DEMO_TODAY, EMERGENCY_KINDS, FEEDBACK_WHY, NEXT_ACTIONS, ORGS, PROGRAMS, STORAGE_KEY, WELFARE,
  addDays, daysSince, gapElders, lastRecord, lowStreak, memos,
} from "@/lib/mock";
import type { Dashboard, Elder, Emergency, EmergencyStatus, FeedbackKind, TodayItem } from "@/lib/types";
import { IconCheck, IconPin, IconWarn, IconWhy } from "@/components/icons";
import Form13Drawer from "./Form13Drawer";

type Tab = "today" | "cases" | "weekly";
const STATUSES: EmergencyStatus[] = ["종결", "서비스 중지", "계속+관찰 강화", "오분류"];

export default function SocialWorkerApp() {
  const [db, setDb] = useState<Dashboard | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [tab, setTab] = useState<Tab>("today");
  const [sel, setSel] = useState<string | null>(null);
  const [fbOpen, setFbOpen] = useState<{ id: string; kind: FeedbackKind; why: string; note: string } | null>(null);
  const [reqOpen, setReqOpen] = useState<string | null>(null);
  const [reqNote, setReqNote] = useState("");
  const [reqError, setReqError] = useState("");
  const [acts, setActs] = useState<Record<string, boolean>>({});
  const [showF, setShowF] = useState<Record<string, boolean>>({});
  const [prov, setProv] = useState<Record<string, string>>({});
  const [dec, setDec] = useState<Record<string, string>>({});
  const [modal, setModal] = useState<string | null>(null);
  const [draftOpen, setDraftOpen] = useState(false);

  const load = () => api.getDashboard().then((d) => { setDb(d); setLoadError(false); setSel((s) => s ?? d.today[0]?.elderId ?? d.elders[0]?.id ?? null); }).catch(() => setLoadError(true));
  useEffect(() => {
    load();
    // 같은 브라우저의 생활지원사 화면에서 저장하면 바로 다시 읽어요 (시연용)
    const onStorage = (ev: StorageEvent) => { if (ev.key === STORAGE_KEY) load(); };
    window.addEventListener("storage", onStorage); window.addEventListener("focus", load);
    return () => { window.removeEventListener("storage", onStorage); window.removeEventListener("focus", load); };
  }, []);

  if (loadError) return (
    <div className="panel"><b>화면을 불러오지 못했어요</b><span className="muted">인터넷 연결을 확인해 주세요. 새로 들어온 긴급이 안 보일 수 있어요.</span>
      <button className="btn sm pri" style={{ alignSelf: "flex-start" }} onClick={load}>다시 불러오기</button></div>
  );
  if (!db) return <div className="panel"><div className="loading"><div className="spin" /><span className="muted">오늘의 목록과 긴급을 불러오고 있어요</span></div></div>;

  const byId = (id: string) => db.elders.find((x) => x.id === id)!;
  const choose = (id: string) => { setSel(id); setReqOpen(null); setReqError(""); setTab("today"); };
  const emSet = async (em: Emergency, status: EmergencyStatus | null) => {
    const d = await api.setEmergencyStatus(em.id, status); setDb(d);
    if (status && status !== "오분류") setModal(em.id);
  };

  /* ---------- A. 긴급 칸 ---------- */
  const live = db.emergencies.filter((x) => x.status !== "오분류").length;
  const emCard = (x: Emergency) => {
    const e = byId(x.elderId), day = x.at.split(" ")[0];
    if (x.status === "오분류") return (
      <div key={x.id} className="em-mini">오분류로 표시함 · {x.type} · 가상 어르신 {x.elderId} · {x.at}<button className="link" onClick={() => emSet(x, null)}>되돌리기</button></div>
    );
    return (
      <article key={x.id} className="em-card" aria-label={`긴급 ${x.type} 가상 어르신 ${x.elderId}`}>
        <div>
          <div className="em-top">
            <span className="em-type">⚠ {x.type}</span>
            <button className="em-who" onClick={() => choose(x.elderId)}>가상 어르신 {x.elderId}</button>
            <span className="muted">{x.at} · 생활지원사 {e.worker}</span>
            {x.isNew && <span className="badge attn">방금 들어옴</span>}
            {x.assumed && <span className="badge asm">가정 · 긴급 분류는 A 확인 필요</span>}
          </div>
          <p className="em-quote">&ldquo;{x.text}&rdquo; <span className="muted">(생활지원사 기록 원문)</span></p>
          <div className="due"><span>유선 보고 {addDays(day, 1)}까지 · 1일 이내</span><span>서류 보고 {addDays(day, 3)}까지 · 3일 이내</span></div>
          {x.status ? (
            <>
              <div className="em-done"><span className="badge gray">처리: {x.status} · {x.decidedAt}</span>
                {x.checked ? <span className="badge ok">✓ 제13호 초안 확인함 · 제출은 직접</span> : <span className="badge brand">제13호 초안 만들어짐</span>}</div>
              <div className="em-acts">
                <button className="btn sm pri" style={{ padding: "0 16px" }} onClick={() => setModal(x.id)}>제13호 초안 {x.checked ? "다시 보기" : "확인·수정"} ▸</button>
                <button className="link" onClick={() => emSet(x, null)}>처리 바꾸기</button>
              </div>
            </>
          ) : (
            <>
              <div className="lab" style={{ margin: "14px 0 6px" }}>처리 결과 (전담복지사가 골라요)</div>
              <div className="em-acts">{STATUSES.map((s) => <button key={s} className={`emb ${s === "오분류" ? "alt" : ""}`} onClick={() => emSet(x, s)}>{s}</button>)}</div>
              <div className="muted" style={{ marginTop: 6 }}>고르면 서식 제13호(특이사항 보고) 초안이 만들어져요. 오분류는 초안 없이 접혀요.</div>
            </>
          )}
        </div>
        <div className="em-notice" role="note">
          <b><IconWarn /> 시스템은 신고·보고를 대신하지 않습니다</b>
          <span>화면에 떠도 신고와 보고는 사람이 직접 해요.</span>
          <ol><li>현장 생활지원사가 먼저 <b>119·112</b></li><li>전담복지사에게 <b>유선 보고</b></li><li>보호자 안내</li></ol>
          <small>학대 의심 1577-1389 · 근거: 업무매뉴얼 p.129 (B 요구사항 v1)</small>
        </div>
      </article>
    );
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
        <button className="li-main" onClick={() => choose(x.elderId)}><span className="rk">{x.rank}</span><span className="li-c">
          <span className="t1"><b>가상 어르신 {x.elderId}</b><span className={`badge ${e.group === "중점" ? "brand" : "gray"}`}>{e.group}돌봄군</span><span className="score" title="점수 계산 방식은 2단계에서 정해요">점수 미정</span></span>
          <span className="why"><IconWhy /><span>{x.reason}</span></span>
          <span className="ev">근거 · {x.evidence}</span>
          <span className="t2">{delta}</span></span></button>
        {bottom}
      </div>
    );
  };
  const active = db.today.filter((x) => !db.feedback[x.elderId] || db.feedback[x.elderId].kind === "수정");
  const done = db.today.filter((x) => db.feedback[x.elderId] && db.feedback[x.elderId].kind !== "수정");
  const gaps = gapElders(db.elders);

  /* ---------- D. 상세 + F. 연계 추천 ---------- */
  const detail = (e: Elder) => {
    const hasRecords = e.records.length > 0;
    const mx = db.today.find((m) => m.elderId === e.id), em = db.emergencies.find((z) => z.elderId === e.id && z.status !== "오분류");
    const topic = lowStreak(e) >= 1 ? "식사량" : "최근 기록", req = db.requests[`${e.id}|${topic}`];
    const causeKnown = Boolean(e.cause && e.cause !== "모르겠어요");
    const last = memos(e).slice(-1)[0];
    let ask;
    if (em) ask = <div className="srmsg" style={{ fontSize: 13.5 }}>긴급 건이에요. 확인 요청 대신 <b>전화로 확인</b>해요. (긴급 10가지에는 확인 요청 버튼이 없어요)</div>;
    else if (causeKnown) ask = <div className="cause"><IconCheck /><div><b>원인: {e.cause}</b><span className="muted">생활지원사가 기록할 때 이유 묻기에서 답했어요 · 그래서 확인 요청 버튼 대신 원인을 보여 줘요</span></div></div>;
    else if (req) ask = <div className="req"><b>확인 요청 보냄 · {req.date} · 답 기다림</b><span className="muted">같은 어르신·같은 주제({topic}) 요청은 하나만 열 수 있어요{req.note ? ` · 덧붙인 말: "${req.note}"` : ""}</span></div>;
    else if (reqOpen === e.id) ask = (
      <div className="req"><div className="lab">자동으로 붙는 내용 (이미 아는 것)</div>
        <ul className="known"><li>가상 어르신 {e.id} · {e.group}돌봄군 · 수성구 {e.dong}</li>{mx && <li>{mx.reason}</li>}{last && <li>{last.date} 기록: &ldquo;{last.text}&rdquo;</li>}<li>원인: {e.cause === "모르겠어요" ? "생활지원사도 모름" : "기록 없음"}</li></ul>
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
    const autoF = mx?.rank === 1;
    const fOpen = showF[e.id] || autoF;
    return (
      <div className="panel det">
        <div className="dhead"><span className="av">{e.id}</span><div><b>가상 어르신 {e.id}</b><span className="muted">{e.group}돌봄군 · 수성구 {e.dong} · 담당 생활지원사 {e.worker}</span></div>
          <div style={{ marginLeft: "auto", display: "flex", gap: 6, flexWrap: "wrap" }}>{em && <span className="badge attn">긴급 처리 중</span>}{mx && <span className="badge brand">오늘의 목록 {mx.rank}위</span>}</div></div>
        <div className="dsec"><h4>최근 기록 {hasRecords && <small>확인 전화를 줄이려고 먼저 한 화면에 보여 줘요</small>}</h4>
          {hasRecords ? <>
          <div className="week">{e.records.slice(-4).map((r, i) => <div key={i} className={`${r.meal === "소량" ? "lo" : ""} ${r.date === DEMO_TODAY.md ? "new" : ""}`}>{r.date}<b>{r.meal ?? "—"}</b></div>)}</div>
          <div className="recs">{memos(e).slice().reverse().map((m, i) => <div key={i} className="memo"><b>{m.date} · 생활지원사 {e.worker}</b>{m.text}</div>)}</div>
          <div className="alert"><small>미정 · 태그 구조 (신은혜 공유 기다림)</small>상태·변화한 점·체크해야 할 점 표시 자리</div>
          </> : <div className="box record-state"><b>아직 기록이 없어요</b><span>첫 방문 기록이 들어오면 여기에 쌓여요.</span></div>}
        </div>
        {hasRecords && <div className="dsec"><h4>원인 · 확인 요청</h4>{ask}</div>}
        <div className="dsec"><h4>권장 다음 행동 <small>업무매뉴얼에 있는 행동만 · 고르는 건 전담복지사</small></h4>
          <div className="nexts">{NEXT_ACTIONS.map((n, i) => {
            if (!hasRecords && n !== "방문 상담") return null;
            if (i === 0) return <button key={n} disabled={Boolean(reqDisabled)} onClick={() => setReqOpen(e.id)}>{n}{reqDisabled && <><br /><small>{reqDisabled}</small></>}</button>;
            if (i === 5) return <button key={n} className="go" onClick={() => { setShowF({ ...showF, [e.id]: true }); setTimeout(() => document.getElementById("fsec")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); }}>{n} ▾</button>;
            const k = `${e.id}|${n}`, on = acts[k];
            return <button key={n} className={on ? "sel" : ""} onClick={() => setActs({ ...acts, [k]: !on })}>{on ? "✓ " : ""}{n}</button>;
          })}</div></div>
        {hasRecords && fOpen && recommend(e, autoF && !showF[e.id])}
      </div>
    );
  };

  const recommend = (e: Elder, auto: boolean) => {
    const kk = ORGS[e.dong] || [], all = [...kk, ...WELFARE];
    const provider = prov[e.id] || all[0].name, decision = dec[e.id];
    const txt = memos(e).map((m) => m.text).join(" ");
    const pg = (i: number) => [PROGRAMS[i % 5], PROGRAMS[(i + 2) % 5]].map((p) => <span key={p[1]}>{p[0]} · {p[1]}<span className="dm">더미</span></span>);
    const org = (o: (typeof all)[number], i: number) => <div key={o.name} className="org"><b><span className="num">{i + 1}</span>{o.name}</b><span className="addr">{o.address}</span><div className="pg">{pg(i)}</div></div>;
    return (
      <div className="dsec" id="fsec"><h4>연계 추천 <small>{auto ? "오늘의 목록 상위라 자동으로 보여 줘요 (몇 위까지인지 미정)" : "“연계 추천 보기”를 눌러서 열었어요"}</small></h4>
        <div className="muted" style={{ marginTop: -4 }}>서식 제7호 한 줄 · 결정은 전담복지사가 해요</div>
        <table className="f7"><tbody>
          <tr><td>대분류</td><td>사회참여지원</td></tr>
          <tr><td>중분류</td><td>사회참여 활동</td></tr>
          <tr><td>서비스 목표</td><td>또래와 만나는 시간 늘리기 <span className="ai">AI 예시</span></td></tr>
          <tr><td>소분류</td><td>사회관계활동</td></tr>
          <tr><td>상세 내용</td><td>같은 동 경로당 프로그램 참여 안내 <span className="ai">AI 예시</span></td></tr>
          <tr><td>제공자</td><td><select aria-label="제공자 고르기" value={provider} onChange={(ev) => setProv({ ...prov, [e.id]: ev.target.value })}>{all.map((o) => <option key={o.name}>{o.name}</option>)}</select></td></tr>
          <tr><td>주기·빈도·시간</td><td><div className="empty3"><input placeholder="주기" aria-label="주기" /><input placeholder="빈도" aria-label="빈도" /><input placeholder="시간" aria-label="시간" /><span className="muted">비워 뒀어요 · 전담복지사가 채워요</span></div></td></tr>
        </tbody></table>
        {e.group === "일반" ? (
          <>
            <div className="facts"><div>일반돌봄군 한도<b>월 16시간 미만</b></div><div>현재 계획<b>12시간 <span className="dm">더미</span></b></div><div>남은 여유<b>약 4시간</b></div></div>
            <div className="muted" style={{ marginTop: -4 }}>판단용 사실 · 한도는 B 요구사항 v1 예시, 여유는 직접 계산</div>
          </>
        ) : <div className="alert"><small>확인 필요 · B</small>중점돌봄군 시간 기준을 받으면 판단용 사실을 보여 줘요</div>}
        <div className="recs">
          <div className="memo"><b>근거 기록</b>{memos(e).slice(-2).map((m) => `${m.date} "${m.text}"`).join(" / ")}</div>
          <div className="memo"><b>주의사항 <span className="ai">AI 예시</span></b>{/무릎|허리|아프|넘어지/.test(txt) ? "거동이 불편할 수 있어요. 계단이나 먼 곳은 피해요" : "특별한 주의사항은 없어요"}</div>
        </div>
        <div className="basis"><IconPin />거리가 아니라 같은 동·구 기준입니다</div>
        <div className="fgrid">
          <div className="orgs">
            <h5>경로당 · 같은 동 ({e.dong}) {kk.length}곳</h5>
            {kk.length ? kk.map((o, i) => org(o, i)) : <div className="box muted">같은 동에 등록된 경로당 자료가 없어요. 같은 구 복지관을 먼저 보여 줘요</div>}
            <h5>복지관 · 같은 구 (수성구) {WELFARE.length}곳</h5>
            {WELFARE.map((o, i) => org(o, i + kk.length))}
            <div className="muted">※ 프로그램 정보는 <span className="dm">더미</span>예요. 어르신께 안내하기 전에 기관에 확인해요. 기관 이름·주소는 대구시 공개 데이터예요 (데모는 경로당 이름에 동이 들어간 곳만 골랐어요).</div>
          </div>
          <div className="map"><div className="mtop">지도 <span className="badge gray">핀 {all.length}곳</span></div>
            <div className="canvas"><div className="slot"><small>지도 API 선택 미정 · UI·UX 담당</small>기관 주소를 지도 API에 넘겨 핀으로 보여 줘요. 좌표는 미리 저장하지 않아요</div></div>
            <div className="mcap">거리가 아니라 같은 동·구 기준이에요. 지도로 한 번 더 봐 주세요</div>
            <ol>{all.map((o) => <li key={o.name}>{o.name} — {o.address.replace("대구 ", "")}</li>)}</ol></div>
        </div>
        {decision ? (
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}><span className={`badge ${decision === "연계" ? "ok" : "gray"}`}>{decision === "연계" ? "✓ 연계하기로 결정" : "보류"} · 제공자 {provider}</span>
            <button className="link" onClick={() => { const d = { ...dec }; delete d[e.id]; setDec(d); }}>되돌리기</button></div>
        ) : (
          <div className="fbacts" style={{ justifyContent: "flex-start" }}><button className="btn sm" onClick={() => setDec({ ...dec, [e.id]: "보류" })}>보류</button><button className="btn sm pri" onClick={() => setDec({ ...dec, [e.id]: "연계" })}>연계하기</button></div>
        )}
        <details className="others"><summary>나머지 6가지 연계 · 연결처와 추천 방식 미정 (4단계)</summary><ul><li>생활지원</li><li>주거지원</li><li>건강지원</li><li>특화지원</li><li>장기요양</li><li>통합돌봄</li></ul></details>
      </div>
    );
  };

  const modalEm = db.emergencies.find((x) => x.id === modal && x.form13);
  const selected = sel ? db.elders.find((x) => x.id === sel) : null;

  return (
    <>
      {/* A. 긴급 칸: 늘 맨 위, 아침 목록과 따로 */}
      <section aria-label="긴급">
        <div className="em-head"><h2><IconWarn />긴급 {live > 0 && <span className="badge attn">{live}건</span>}</h2><span className="muted">들어오는 즉시 떠요 · 아침 목록과 따로</span>
          <details><summary>긴급 종류 10가지</summary><p>{EMERGENCY_KINDS}</p></details></div>
        {db.emergencies.length
          ? <div className="em-list">{db.emergencies.map(emCard)}</div>
          : <div className="em-empty">지금 들어온 긴급은 없어요. 새 긴급은 이 칸에 바로 떠요.</div>}
      </section>

      <div className="jhead">
        <div className="jtabs" role="tablist">
          {([["today", "오늘"], ["cases", "사례 일정"], ["weekly", "주간 요약"]] as [Tab, string][]).map(([k, n]) =>
            <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{n}</button>)}
        </div>
        <div className="jlegend">
          <span className="badge brand">B 요구사항 버전 1 (12/10) 기준</span>
          <span><i className="lg-todo" />미정</span><span><span className="badge asm">가정</span>A 확인 필요</span><span><span className="dm">더미</span>가짜 정보</span>
          <button className="ghost" onClick={async () => { setDb(await api.resetDemo()); setSel(null); setFbOpen(null); setActs({}); setShowF({}); setDec({}); }}>시연 처음부터</button>
        </div>
      </div>

      {tab === "today" && (
        <div className="today">
          <div className="col-l">
            <div className="panel">
              <div className="ph"><h3>오늘의 목록</h3><span className="muted">{db.builtAt} 기준 · 하루 동안 고정</span></div>
              <div className="alert"><small>데모 임시 · 신호 기준·점수·보일 인원 미정 (2단계)</small>지금은 &ldquo;식사량 소량이 몇 주 연속인지&rdquo;만 봐요. 전체 순위가 아니라 신호가 있는 분만 보여요</div>
              {active.length ? active.map(liRow) : <div className="box muted">{db.today.length ? "모두 처리했어요" : "오늘은 신호가 있는 분이 없어요. 신호가 없다고 괜찮다는 뜻은 아니에요. 기록 끊긴 분도 같이 봐 주세요."}</div>}
              {done.length > 0 && <details className="donegrp" open><summary>처리함 {done.length}명 · 아래로 내려감</summary>{done.map(liRow)}</details>}
              <div className="muted">확인·수정·무시는 날짜와 함께 남아요. 나중에 순서를 맞추는 데 써요.</div>
            </div>
            <div className="panel">
              <div className="ph"><h3>기록 끊긴 분</h3><span className="muted">오늘의 목록과 따로</span></div>
              <div className="alert"><small>며칠부터 &ldquo;끊김&rdquo;인지 미정 (2단계)</small>데모 임시: 마지막 방문 회차(12/2) 뒤로 기록이 없는 분</div>
              {gaps.length ? gaps.map((e) => {
                const last = lastRecord(e);
                if (!last) return null;
                return (
                <button key={e.id} className={`gaprow ${sel === e.id ? "on" : ""}`} onClick={() => choose(e.id)}>
                  <span className="av">{e.id}</span>
                  <span><b>가상 어르신 {e.id}</b> <span className={`badge ${e.group === "중점" ? "brand" : "gray"}`}>{e.group}</span><br />
                    <span className="muted">마지막 기록 {last.date} · 평소 {e.group === "중점" ? "주 방문2+전화1" : "주 전화2+방문1"}</span></span>
                  <span className="d">{daysSince(last.date)}일째</span>
                </button>
                );
              }) : <div className="box muted">평소 주기보다 오래 기록 없는 분이 없어요</div>}
              <div className="muted">평소 주기 참고: 일반 주 전화2+방문1, 중점 주 방문2+전화1 (B 요구사항 v1)</div>
            </div>
          </div>
          {selected ? detail(selected) : <div className="panel muted">왼쪽에서 어르신을 골라 주세요</div>}
        </div>
      )}

      {tab === "cases" && (
        <div className="panel"><div className="ph"><h3>사례 일정</h3><span className="muted">항목은 정해짐, 화면 세부는 미정 · 날짜는 더미</span></div>
          <table className="cases"><thead><tr><th>종류</th><th>어르신</th><th>날짜</th><th>할 일</th><th /></tr></thead><tbody>
            {CASES.map((c) => <tr key={c.kind}><td className="ctype">{c.kind}</td><td>가상 어르신 {c.elderId}</td><td>{c.date}</td><td>{c.todo}</td><td>{c.draft && <button className="ghost" onClick={() => setDraftOpen(!draftOpen)}>재사정 초안 보기</button>}</td></tr>)}
          </tbody></table>
          {draftOpen && <div className="alert"><small>가정 · 미정 (project.md 5-4)</small>재사정 초안은 1년치 기록으로 만들어요. 어느 페이지·에이전트가 맡을지 A·팀 합의가 필요해서 아직 비워 뒀어요</div>}
        </div>
      )}

      {tab === "weekly" && (
        <div className="panel"><div className="ph"><h3>주간 요약</h3><span className="muted">주 1회 · 주간회의·사례실무회의용</span></div>
          <div className="slot"><small>내용 미정 · B (뒤 단계)</small>들어갈 내용이 정해지면 이 자리에 한 장으로 보여 줘요</div></div>
      )}

      <p className="muted">시연용이에요. 어르신·기록·프로그램은 가상이고, AI 결과는 미리 정한 예시예요. 경로당·복지관 이름과 주소만 대구시 공개 데이터예요.</p>

      {modalEm && (
        <Form13Drawer em={modalEm} onClose={() => setModal(null)}
          onSave={async (form, checked) => { setDb(await api.saveForm13(modalEm.id, form, checked)); if (checked) setModal(null); }} />
      )}
    </>
  );
}
