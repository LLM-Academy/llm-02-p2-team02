"use client";
// 서식 제13호 대상자 특이사항 보고 · 초안 편집 (칸: 노인맞춤돌봄_서식_2026.pdf 4장)
// 제출은 사람이 직접 해요. 이 화면에는 제출 버튼이 없어요 (B 요구사항 v1).
import { useEffect, useState } from "react";
import { FORM13_TYPES, addDays } from "@/lib/mock";
import type { Emergency, Form13 } from "@/lib/types";

type Props = { em: Emergency; onClose: () => void; onSave: (form: Form13, checked: boolean) => void };
type Key = Exclude<keyof Form13, "types">;

export default function Form13Drawer({ em, onClose, onSave }: Props) {
  const [f, setF] = useState<Form13>(em.form13!);
  const [copied, setCopied] = useState("");
  const day = em.at.split(" ")[0];
  const set = (k: Key, v: string) => setF((x) => ({ ...x, [k]: v }));
  const close = () => { onSave(f, em.checked); onClose(); };

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => { if (ev.key === "Escape") close(); };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  });

  const inp = (k: Key, label: string, o: { ai?: boolean; dm?: boolean; area?: boolean; rows?: number; wide?: boolean; hint?: string; ph?: string } = {}) => (
    <div className={`fr ${o.wide ? "wide" : ""}`}>
      <label htmlFor={`r-${k}`}>{label}{o.ai && <span className="ai">AI 초안</span>}{o.dm && <span className="dm">더미</span>}</label>
      {o.area
        ? <textarea id={`r-${k}`} rows={o.rows || 3} value={f[k]} onChange={(ev) => set(k, ev.target.value)} />
        : <input id={`r-${k}`} value={f[k]} placeholder={o.ph || "직접 입력"} onChange={(ev) => set(k, ev.target.value)} />}
      {o.hint && <small>{o.hint}</small>}
    </div>
  );
  const radio = (k: Key, label: string, opts: string[], ai?: boolean) => (
    <div className="fr"><span className="flab">{label}{ai && <span className="ai">AI 초안</span>}</span>
      <div className="rg">{opts.map((o) => <label key={o} className="rb"><input type="radio" name={`r-${k}`} checked={f[k] === o} onChange={() => set(k, o)} />{o}</label>)}</div></div>
  );
  const toggleType = (t: string) => setF((x) => ({ ...x, types: x.types.includes(t) ? x.types.filter((y) => y !== t) : [...x.types, t] }));
  const text = () => {
    const L: [string, string][] = [["시·도명", f.sido], ["시·군·구명", f.sigungu], ["수행기관명", f.org], ["성명", f.name], ["생년월일", f.birth], ["성별", f.sex], ["주소", f.addr], ["수급여부", f.recv], ["서비스 개시일", f.start], ["대상구분", f.grp], ["특화지원 제공여부", f.special], ["생활환경", f.env], ["비상연락망", f.contact], ["사고유형", f.types.join(", ")], ["발생장소", f.place + (f.placeEtc ? ` (${f.placeEtc})` : "")], ["발생일시", f.at], ["원인", f.cause], ["발견일시", f.found], ["최초발견자", f.finder], ["상세내용", f.detail], ["조치현황", f.action], ["비고", f.note]];
    return "[서식 제13호 대상자 특이사항 보고 · 초안]\n" + L.map(([k, v]) => `${k}: ${v || ""}`).join("\n");
  };

  return (
    <div className="modal-bg" onClick={(ev) => { if (ev.target === ev.currentTarget) close(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="m-t">
        <div className="m-head"><div><div className="muted">{em.type} · 가상 어르신 {em.elderId} · {em.at} · 처리 {em.status}</div><h2 id="m-t">서식 제13호 대상자 특이사항 보고 · 초안</h2></div>
          <button className="ghost" onClick={close}>닫기 ✕</button></div>
        <div className="m-warn"><b>제출은 사람이 직접 해요.</b> 이 화면에는 제출 버튼이 없어요. 초안을 확인·수정한 뒤 기관 절차대로 제출해요. · 유선 보고 {addDays(day, 1)}까지 · 서류 {addDays(day, 3)}까지</div>
        <div className="m-body">
          <h3>수행기관 정보</h3>
          <div className="fg">{inp("sido", "시·도명")}{inp("sigungu", "시·군·구명")}{inp("org", "수행기관명", { ph: "수행기관 이름" })}</div>
          <h3>대상자 인적사항</h3>
          <div className="fg">
            {inp("name", "성명", { ai: true })}{inp("birth", "생년월일")}{inp("sex", "성별")}{inp("addr", "주소", { ai: true, hint: "읍·면·동까지만 적어요" })}
            {radio("recv", "수급여부", ["기초", "차상위", "일반"])}{inp("start", "서비스 개시일")}{radio("grp", "대상구분", ["중점", "일반", "퇴원"], true)}{radio("special", "특화지원 제공여부", ["예", "아니오"])}
            {inp("env", "생활환경", { area: true, wide: true, hint: "가족관계, 사회관계, 건강상태, 경제상태 등을 간단히" })}{inp("contact", "비상연락망", { wide: true, hint: "연락 가능한 가족, 친인척 등" })}
          </div>
          <h3>사고경위 및 조치사항</h3>
          <div className="fg">
            <div className="fr wide"><span className="flab">사고유형 <small>중복 체크 가능 · AI가 고르지 않아요</small></span>
              <div className="rg">{FORM13_TYPES.map((t) => <label key={t} className="rb"><input type="checkbox" checked={f.types.includes(t)} onChange={() => toggleType(t)} />{t}</label>)}</div></div>
            {radio("place", "발생장소", ["댁내", "댁외"], Boolean(em.form13?.place))}{inp("placeEtc", "댁외일 때 장소", { ph: "예: 동네 시장" })}
            {inp("at", "발생일시", { ai: true })}{inp("cause", "원인", { ph: "확인되면 적어요" })}{inp("found", "발견일시", { ai: true })}{inp("finder", "최초발견자", { ai: true })}
            {inp("detail", "상세내용", { area: true, rows: 4, wide: true, ai: true, hint: "사고 및 발견 경위를 시간대별로 적어요" })}{inp("action", "조치현황", { area: true, wide: true, ai: true })}{inp("note", "비고", { wide: true })}
          </div>
          <p className="muted">칸 구성은 노인맞춤돌봄_서식_2026.pdf 4장(제13호) 원본을 보고 옮겼어요. 비어 있는 칸은 사람이 채워요.</p>
        </div>
        <div className="m-foot">
          <button className="btn" onClick={async () => { try { await navigator.clipboard.writeText(text()); setCopied("복사했어요"); } catch { setCopied("복사 안 됨"); } }}>{copied || "초안 복사"}</button>
          <button className="btn pri" style={{ flex: 1 }} onClick={() => onSave(f, true)}>다 확인했어요</button>
        </div>
      </div>
    </div>
  );
}
