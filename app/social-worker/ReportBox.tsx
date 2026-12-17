"use client";
// 전담복지사 보고 창 (혜림 12/17): 생활지원사 기록에서 올라온 보고를 어르신 모두 모아 화면 가운데에 보여 줘요. 긴급은 아니에요
// 새 보고가 있으면 왼쪽 아래 아우리가 종과 같이 움직이고(Auri.tsx), 아우리를 누르면 이 창이 열려요
import { useState } from "react";
import Image from "next/image";
import { avatarOf, daysSince, lt, nameOf } from "@/lib/mock";
import type { Elder } from "@/lib/types";
import { useModalFocus } from "./useModalFocus";

const NEW_DAYS = 7; // 설정값: 며칠 안에 올라온 보고까지 "새 보고"로 알릴지 (그 전 것은 창에서만 보여요)
const PAGE = 20; // 설정값: 한 번에 보여 줄 보고 수
export type Report = { key: string; elderId: string; date: string; text: string };
/** 모든 어르신의 보고. 최근 것 먼저 */
export const reportsOf = (elders: Elder[]): Report[] => elders.flatMap((e) => (e.reports ?? []).map((r) => ({ key: `${e.id}|${r.date}|${r.text}`, elderId: e.id, ...r })))
  .filter((r, i, all) => all.findIndex((x) => x.key === r.key) === i).sort((a, b) => (a.date === b.date ? 0 : lt(a.date, b.date) ? 1 : -1));
export const isNewReport = (r: Report, seen: string[]) => daysSince(r.date) < NEW_DAYS && !seen.includes(r.key);

export default function ReportBox({ list, fresh, elder, onClose, onElder, onUp }: {
  list: Report[]; fresh: string[]; elder: (id: string) => Elder; onClose: () => void; onElder: (id: string) => void; onUp: (id: string, from: string) => void;
}) {
  const box = useModalFocus<HTMLDivElement>(), [n, setN] = useState(PAGE);
  return (
    <div className="modal-bg rep-bg" onClick={(ev) => { if (ev.target === ev.currentTarget) onClose(); }} onKeyDown={(ev) => { if (ev.key === "Escape") onClose(); }}>
      <div className="modal rep-box" role="dialog" aria-modal="true" aria-labelledby="rep-t" ref={box} tabIndex={-1}>
        <header><div><h2 id="rep-t">전담복지사 보고 <b>{list.length}건</b></h2><p>생활지원사 기록에서 올라온 보고예요 · 긴급은 아니에요 · 판단은 전담복지사가 해요</p></div>
          <button className="rep-x" aria-label="닫기" title="닫기" onClick={onClose}>✕</button></header>
        <ul>{list.slice(0, n).map((r) => { const memos = elder(r.elderId).records.filter((m) => m.date === r.date && m.text); return (
          <li key={r.key} className={fresh.includes(r.key) ? "new" : ""}>
            <div><Image src={avatarOf(r.elderId)} alt="" width={48} height={48} unoptimized />
              <p><button className="rep-who" title="이 어르신 화면으로 가기" onClick={() => onElder(r.elderId)}>{nameOf(r.elderId)}</button><b>{r.date}</b>{fresh.includes(r.key) && <i>새 보고</i>}<span>{r.text}</span></p>
              <button className="up-btn" onClick={() => onUp(r.elderId, `${r.date} 기록: ${r.text}`)}>긴급으로 올리기</button></div>
            {memos.map((m, k) => <blockquote key={k}>{m.way && `${m.way} 메모: `}&ldquo;{m.text}&rdquo;</blockquote>)}</li>); })}
          {list.length > n && <li className="rep-more"><button className="btn sm" onClick={() => setN(n + PAGE)}>더 보기 ({list.length - n}건)</button></li>}</ul>
      </div>
    </div>
  );
}