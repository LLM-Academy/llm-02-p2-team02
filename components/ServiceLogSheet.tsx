"use client";
// 서식 제10호 한 달 표 (신은혜 12/15) — 어르신 한 분의 "00월 대상자별 서비스제공결과"
// - 생활지원사 "업무일지 작성하기"(app/caregiver/ServiceLogBook.tsx)가 써요.
// - onSave 를 주면 줄마다 [수정하기]가 생겨요. 안 주면 보기만 해요 (나중에 전담복지사 화면에 붙일 때 쓸 수 있어요 · 수정 버튼 없음은 은혜 결정).
// - 넓은 화면: 종이 서식과 같은 칸 배치예요. 좁은 자리(640px 아래): 하루를 카드 한 장으로 보여 줘요 (service-log.css 맨 아래 · 혜림 12/15).
// - 업무내용 칸: 위에 한 줄 요약(AI가 쓴 글 · 고칠 수 있음), 아래에 메모 원문(그대로).
import { useEffect, useState } from "react";
import "./service-log.css";
import type { Elder } from "@/lib/types";

/** 서식 제10호 한 줄 (GET /api/service-logs 의 rows 한 칸 · lib/server/serviceLogs.ts 의 ServiceLogRow 와 같은 모양) */
export type LogRow = { id: string; date: string; way: "방문" | "전화" | null; services: string[]; start: string; end: string; minutes: number | null; text: string; memo: string; missed: boolean };
export type LogPatch = { text: string; start: string; end: string };
/** 이번에 화면에서 저장한 줄 (예시 모드에서 오늘 줄을 채우는 데 써요) */
export type FreshLog = { id: string; recId?: string; date: string; way: string; text: string; start?: string; end?: string; memo?: string; services?: string[] };

export const hm = (v: string) => { const d = v.replace(/\D/g, "").slice(0, 4); if (d.length === 3 && +d.slice(0, 2) > 23) return `0${d[0]}:${d.slice(1)}`; return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d; }; // "930" → "09:30"
export const isHm = (t: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
const toMin = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3);
export const minsOf = (s: string, e: string) => (isHm(s) && isHm(e) && toMin(e) > toMin(s) ? toMin(e) - toMin(s) : null);
export const shiftMonth = (month: string, n: number) => { const [y, m] = month.split("-").map(Number); const d = new Date(Date.UTC(y, m - 1 + n, 1)); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`; };
export const elderName = (x: Elder) => x.name ?? `가상 어르신 ${x.id}`;
const md = (iso: string) => `${+iso.slice(5, 7)}/${+iso.slice(8, 10)}`;
const svcOf = (way: string | null | undefined) => (way === "전화" ? ["전화 안부확인"] : way === "방문" ? ["방문 안부확인"] : []);

/** 예시 모드: 화면이 가진 예시 기록 + 이번에 저장한 줄 → 그 달의 줄. 예시 기록에는 업무내용 요약과 종료시간이 없어서 비어 있어요 */
export function demoRows(e: Elder, month: string, fresh: FreshLog[] = []): LogRow[] {
  const [y, m] = month.split("-");
  const rows: LogRow[] = e.records.flatMap((r, i) => {
    const [rm, rd] = r.date.split("/").map(Number);
    if (rm !== +m || !rd) return [];
    return [{ id: `demo-${e.id}-${i}`, date: `${y}-${m}-${String(rd).padStart(2, "0")}`, way: r.way ?? null, services: svcOf(r.way), start: r.time ?? "", end: "", minutes: null, text: "", memo: r.text, missed: r.text.startsWith("(못 만남") }];
  });
  for (const f of fresh.filter((x) => x.id === e.id && x.date.startsWith(month))) {
    const at = rows.map((r) => r.date).lastIndexOf(f.date);
    const row: LogRow = { id: f.recId ?? `fresh-${f.id}-${f.date}`, date: f.date, way: f.way === "전화" ? "전화" : "방문", services: f.services ?? svcOf(f.way), start: f.start ?? "", end: f.end ?? "", minutes: minsOf(f.start ?? "", f.end ?? ""), text: f.text, memo: f.memo ?? (at >= 0 ? rows[at].memo : ""), missed: false };
    if (at >= 0) rows[at] = row; else rows.push(row);
  }
  return rows.sort((a, b) => a.date.localeCompare(b.date));
}

type Props = {
  elder: Elder; month: string;
  rows: LogRow[] | null; // null = 불러오는 중
  error?: string;
  onSave?: (id: string, patch: LogPatch) => Promise<void>; // 없으면 보기만
  onEditing?: (on: boolean) => void; // 고치는 중인지 (나가기 전에 물어보는 데 써요)
};

/** 표 하나. 어르신이나 달이 바뀌면 key 를 바꿔서 새로 그려 주세요 (고치던 내용을 비워요) */
export default function ServiceLogSheet({ elder, month, rows, error, onSave, onEditing }: Props) {
  const [fixed, setFixed] = useState<Record<string, Partial<LogRow>>>({}); // 이 화면에서 고쳐 저장한 값
  const [edit, setEdit] = useState<({ id: string } & LogPatch) | null>(null);
  const editing = Boolean(edit);
  useEffect(() => { onEditing?.(editing); return () => onEditing?.(false); }, [editing]); // eslint-disable-line react-hooks/exhaustive-deps
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const list = (rows ?? []).map((r) => ({ ...r, ...fixed[r.id] }));
  const wrong = !edit ? "" : (edit.start && !isHm(edit.start)) || (edit.end && !isHm(edit.end)) ? "시간은 09:30처럼 숫자 네 개로 적어 주세요."
    : isHm(edit.start) && isHm(edit.end) && toMin(edit.end) <= toMin(edit.start) ? "종료시간이 시작시간보다 늦어야 해요." : !edit.text.trim() ? "업무내용이 비어 있어요." : "";
  const keep = async () => {
    if (!edit || !onSave) return;
    if (wrong) { setErr(wrong); return; }
    const patch = { text: edit.text.trim(), start: edit.start, end: edit.end };
    setBusy(true); setErr("");
    try { await onSave(edit.id, patch); setFixed((f) => ({ ...f, [edit.id]: { ...patch, minutes: minsOf(patch.start, patch.end) } })); setEdit(null); }
    catch (x) { setErr(`저장하지 못했어요. ${x instanceof Error ? x.message + " " : ""}고친 내용은 이 화면에 남아 있어요.`); }
    finally { setBusy(false); }
  };

  return (
    <>
      <div className="f10p-no">&lt;서식 제10호&gt; 노인맞춤돌봄서비스 제공지</div>
      <div className="f10p-scroll">
        <table className="f10p">
          <colgroup><col style={{ width: 40 }} /><col style={{ width: 52 }} /><col style={{ width: 88 }} /><col style={{ width: 60 }} /><col style={{ width: 60 }} /><col style={{ width: 58 }} /><col /></colgroup>
          <thead>
            <tr><th colSpan={7} className="f10p-title">{+month.slice(5)}월 대상자별 서비스제공결과</th></tr>
            <tr><td colSpan={7} className="f10p-whobox">
              <div className="f10p-who">
                <b>대상자명</b><span>{elderName(elder)}</span><b>생년월일</b><span></span><b>성별</b><span>{elder.sex ?? ""}</span><b>주소</b><span>{[elder.gu, elder.dong].filter(Boolean).join(" ")}</span>
              </div></td></tr>
            <tr className="f10p-cols"><th>연번</th><th>일자</th><th>서비스명</th><th>시작시간</th><th>종료시간</th><th>소요시간</th><th>업무내용</th></tr>
          </thead>
          <tbody>
            {error ? <tr><td colSpan={7} className="f10-none" role="alert">{error}</td></tr>
              : !rows ? <tr><td colSpan={7} className="f10-none">불러오는 중이에요…</td></tr>
              : !list.length ? <tr><td colSpan={7} className="f10-none">이 달에는 기록이 없어요.</td></tr>
              : list.map((r, i) => {
                const on = edit?.id === r.id;
                return (
                  <tr key={r.id} className="f10p-day">
                    <td className="c-no">{i + 1}</td><td className="c-date">{md(r.date)}{r.missed && <small>못 만남</small>}</td><td className="c-svc">{r.services.join(", ")}</td>
                    {on ? <>
                      <td className="c-time" data-l="시작시간"><input className="f10-time" aria-label="시작시간" inputMode="numeric" placeholder="00:00" value={edit.start} onChange={(ev) => setEdit({ ...edit, start: hm(ev.target.value) })} /></td>
                      <td className="c-time" data-l="종료시간"><input className="f10-time" aria-label="종료시간" inputMode="numeric" placeholder="00:00" value={edit.end} onChange={(ev) => setEdit({ ...edit, end: hm(ev.target.value) })} /></td>
                      <td className="c-time" data-l="소요시간">{minsOf(edit.start, edit.end) ? `${minsOf(edit.start, edit.end)}분` : ""}</td>
                    </> : <><td className="c-time" data-l="시작시간">{r.start}</td><td className="c-time" data-l="종료시간">{r.end}</td><td className="c-time" data-l="소요시간">{r.minutes ? `${r.minutes}분` : ""}</td></>}
                    <td className="f10p-log">
                      {on ? <textarea aria-label="업무내용 한 줄 요약" placeholder="업무내용을 한 줄로 적어 주세요" value={edit.text} onChange={(ev) => setEdit({ ...edit, text: ev.target.value })} />
                        : <p className="f10-sum"><b className="f10p-tag">한 줄 요약</b> {r.text || <span className="f10-empty">아직 비어 있어요</span>}</p>}
                      {r.memo && <p className="f10p-memo"><b>메모 원문</b> {r.memo}</p>}
                      {/* 휴대폰: 원문은 눌러서 펼쳐요 (위 줄은 넓은 화면용) */}
                      {r.memo && <details className="f10p-memo-m"><summary>메모 원문 보기</summary><p>{r.memo}</p></details>}
                      {on && err && <div className="srmsg" role="alert">{err}</div>}
                      {onSave && <div className="f10-act">
                        {on ? <>
                          <button className="btn sm" disabled={busy} onClick={() => { setEdit(null); setErr(""); }}>취소</button>
                          <button className="btn sm pri" disabled={busy} onClick={keep}>{busy ? "저장하는 중…" : "저장"}</button>
                        </> : <button className="btn sm" disabled={!!edit} onClick={() => { setErr(""); setEdit({ id: r.id, text: r.text, start: r.start, end: r.end }); }}>수정하기</button>}
                      </div>}
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
    </>
  );
}
