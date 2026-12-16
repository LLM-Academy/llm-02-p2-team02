"use client";
// 서식 제13호 대상자 특이사항 보고 · 초안 편집 (칸: 노인맞춤돌봄_서식_2026.pdf 4장)
// 제출은 사람이 직접 해요. 이 화면에는 제출 버튼이 없어요 (B 요구사항 v1).
import { useEffect, useState } from "react";
import { useModalFocus } from "./useModalFocus";
import { FORM13_TYPES, addDays, nameOf } from "@/lib/mock";
import type { Emergency, Form13 } from "@/lib/types";

type Props = { em: Emergency; onClose: () => void; onSave: (form: Form13, checked: boolean) => Promise<boolean> }; // onSave: 저장됐으면 true
type Key = Exclude<keyof Form13, "types">;

export default function Form13Drawer({ em, onClose, onSave }: Props) {
  const [f, setF] = useState<Form13>(em.form13!);
  const [copied, setCopied] = useState("");
  const box = useModalFocus<HTMLDivElement>(); // 창이 열린 동안 뒤 화면 단추는 Tab으로 못 가요
  const day = em.at.split(" ")[0];
  const set = (k: Key, v: string) => setF((x) => ({ ...x, [k]: v }));
  const [busy, setBusy] = useState(false), [failed, setFailed] = useState(false);
  // 저장이 안 되면 쓴 글이 사라지지 않게 창을 그대로 둬요 (안내 글은 화면 위에 떠요)
  const save = async (checked: boolean) => { if (busy) return false; setBusy(true); const ok = await onSave(f, checked); setBusy(false); setFailed(!ok); return ok; };
  // 빈칸이 있으면 확인했다고 남기기 전에 한 번 물어봐요
  const blanks = ([["at", "발생일시"], ["place", "발생장소"], ["cause", "원인"], ["found", "발견일시"], ["finder", "최초발견자"], ["detail", "상세내용"], ["action", "조치현황"]] as [Key, string][]).filter(([k]) => !String(f[k] ?? "").trim()).map(([, n]) => n);
  const confirmAll = () => { if (!blanks.length || window.confirm(`아직 비어 있는 칸이 있어요: ${blanks.join(", ")}\n이대로 확인했다고 남길까요?`)) save(true); };
  const close = async () => { if (await save(em.checked)) onClose(); };

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => { if (ev.key === "Escape") close(); };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  });

  // 발생장소·발생일시·발견일시·최초발견자는 생활지원사 화면에서 받지 않아요 → 전담복지사가 이 화면에서 채워요 (B 요구사항 A, 12/11)
  const SW = <span className="by-sw">전담복지사가 채워요</span>;
  // 전화로 물어볼 것 (최대 3개): 비어 있는 칸을 전화로 확인할 질문 (예시 · 실제 질문은 초안 기능이 줘요)
  const QS: [Key, string][] = [["at", "언제 일어났나요? (발생일시)"], ["finder", "누가 처음 발견했나요? (최초발견자)"], ["place", "집 안이었나요, 집 밖이었나요? (발생장소)"], ["found", "언제 처음 발견했나요? (발견일시)"], ["cause", "왜 그렇게 됐는지 들으셨나요? (원인)"]];
  const asks = QS.filter(([k]) => !f[k]).slice(0, 3);
  const inp = (k: Key, label: string, o: { ai?: boolean; dm?: boolean; sw?: boolean; area?: boolean; rows?: number; wide?: boolean; hint?: string; ph?: string } = {}) => (
    <div className={`fr ${o.wide ? "wide" : ""} ${o.sw && !f[k] ? "need" : ""}`}>
      <label htmlFor={`r-${k}`}>{label}{o.ai && <span className="ai">AI 초안</span>}{o.sw && SW}{o.dm && <span className="dm">더미</span>}</label>
      {o.area
        ? <textarea id={`r-${k}`} rows={o.rows || 3} value={f[k]} onChange={(ev) => set(k, ev.target.value)} />
        : <input id={`r-${k}`} value={f[k]} placeholder={o.ph || "직접 입력"} onChange={(ev) => set(k, ev.target.value)} />}
      {o.hint && <small>{o.hint}</small>}
    </div>
  );
  const radio = (k: Key, label: string, opts: string[], ai?: boolean, sw?: boolean) => (
    <div className={`fr ${sw && !f[k] ? "need" : ""}`}><span className="flab">{label}{ai && <span className="ai">AI 초안</span>}{sw && SW}</span>
      <div className="rg">{opts.map((o) => <label key={o} className="rb"><input type="radio" name={`r-${k}`} checked={f[k] === o} onChange={() => set(k, o)} />{o}</label>)}</div></div>
  );
  const toggleType = (t: string) => setF((x) => ({ ...x, types: x.types.includes(t) ? x.types.filter((y) => y !== t) : [...x.types, t] }));
  const text = () => {
    const L: [string, string][] = [["시·도명", f.sido], ["시·군·구명", f.sigungu], ["수행기관명", f.org], ["성명", f.name], ["생년월일", f.birth], ["성별", f.sex], ["주소", f.addr], ["수급여부", f.recv], ["서비스 개시일", f.start], ["대상구분", f.grp], ["특화지원 제공여부", f.special], ["생활환경", f.env], ["비상연락망", f.contact], ["사고유형", f.types.join(", ")], ["발생장소", f.place + (f.placeEtc ? ` (${f.placeEtc})` : "")], ["발생일시", f.at], ["원인", f.cause], ["발견일시", f.found], ["최초발견자", f.finder], ["상세내용", f.detail], ["조치현황", f.action], ["비고", f.note]];
    return "[서식 제13호 대상자 특이사항 보고 · 초안]\n" + L.map(([k, v]) => `${k}: ${v || ""}`).join("\n");
  };

  return (
    <div className="modal-bg" onClick={(ev) => { if (ev.target === ev.currentTarget) close(); }}>
      <div className="modal" ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="m-t">
        <div className="m-head"><div><div className="muted">{em.type} · {nameOf(em.elderId)} · {em.at} · 처리 {em.status}</div><h2 id="m-t">서식 제13호 대상자 특이사항 보고 · 초안</h2></div>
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
          {asks.length > 0 && (
            <div className="phone-q"><b>☎ 전화로 물어볼 것 <small>비어 있는 칸 · 최대 3개 · 예시</small></b>
              <ol>{asks.map(([k, q]) => <li key={k}>{q}</li>)}</ol></div>
          )}
          <div className="fg">
            <div className="fr wide"><span className="flab">사고유형 <small>중복 체크 가능 · 고르는 건 사람이에요</small></span>
              <div className="rg">{FORM13_TYPES.map((t) => <label key={t} className="rb"><input type="checkbox" checked={f.types.includes(t)} onChange={() => toggleType(t)} />{t}</label>)}</div>
              <small className="cand">후보 (참고만): <b>위기 예방(대응) 사례</b> · {em.type}</small></div>
            {radio("place", "발생장소", ["댁내", "댁외"], false, true)}{inp("placeEtc", "댁외일 때 장소", { ph: "예: 동네 시장" })}
            {inp("at", "발생일시", { sw: true, ph: "예: 2026-12-11 10:30" })}{inp("cause", "원인", { ph: "확인되면 적어요" })}{inp("found", "발견일시", { sw: true, ph: "예: 2026-12-11 10:40" })}{inp("finder", "최초발견자", { sw: true, ph: "예: 생활지원사, 이웃" })}
            {inp("detail", "상세내용", { area: true, rows: 4, wide: true, ai: true, hint: "사고 및 발견 경위를 시간대별로 적어요" })}{inp("action", "조치현황", { area: true, wide: true, ai: true })}{inp("note", "비고", { wide: true })}
          </div>
          <p className="muted">칸 구성은 노인맞춤돌봄_서식_2026.pdf 4장(제13호) 원본을 보고 옮겼어요. 비어 있는 칸은 사람이 채워요.</p>
        </div>
        <div className="m-foot">
          <button className="btn" onClick={async () => { try { await navigator.clipboard.writeText(text()); setCopied("복사했어요"); } catch { setCopied("복사 안 됨"); } }}>{copied || "초안 복사"}</button>
          {failed && <button className="btn" onClick={onClose}>저장하지 않고 닫기</button>}
          <button className="btn pri" style={{ flex: 1 }} disabled={busy} onClick={confirmAll}>{busy ? "저장하는 중…" : "다 확인했어요"}</button>
        </div>
      </div>
    </div>
  );
}
