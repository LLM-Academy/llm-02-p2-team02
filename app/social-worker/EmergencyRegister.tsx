"use client";
// [긴급 직접 등록] 창 (B 요구사항 A, 12/11)
// 전화로 먼저 보고받은 긴급(사망·사고·종사자 안전 위협·실종·연락 두절 등)은 생활지원사 메모가 늦거나 없을 수 있어서
// 전담복지사가 직접 카드를 만들어요. 상세의 [긴급으로 올리기]도 이 창을 어르신이 채워진 채로 열어요.
// 발생·발견 날짜와 시각, 장소, 최초 발견자는 생활지원사 화면에서 받지 않고 여기서 전담복지사가 채워요.
import { useEffect, useState } from "react";
import { DEMO_TODAY, EMERGENCY_TYPES, nameOf } from "@/lib/mock";
import type { Elder, RegisterInput } from "@/lib/types";
import { useModalFocus } from "./useModalFocus";

type Props = { elders: Elder[]; elderId: string | null; from: string | null; onClose: () => void; onSave: (input: RegisterInput) => Promise<void> };

export default function EmergencyRegister({ elders, elderId, from, onClose, onSave }: Props) {
  const [f, setF] = useState<RegisterInput>({ elderId: elderId ?? "", type: "", note: from ?? "", atDay: "", at: "", foundDay: "", found: "", place: "", finder: "" });
  const [busy, setBusy] = useState(false); // 저장하는 동안 두 번 눌러 카드가 두 장 생기지 않게
  // 하나라도 적었으면 Esc나 바깥을 눌러도 안 닫혀요 (적던 글이 사라지지 않게). 닫을 때는 [취소]나 ✕를 눌러요
  const dirty = f.elderId !== (elderId ?? "") || f.note !== (from ?? "") || Boolean(f.type || f.atDay || f.at || f.foundDay || f.found || f.place || f.finder);
  const box = useModalFocus<HTMLDivElement>();
  const set = <K extends keyof RegisterInput>(k: K, v: RegisterInput[K]) => setF((x) => ({ ...x, [k]: v }));
  const today = DEMO_TODAY.iso, yesterday = new Date(Date.parse(today) - 864e5).toISOString().slice(0, 10);
  const future = [f.atDay, f.foundDay].some((d) => d && d > today);
  // 발견이 발생보다 앞이면 잘못 적은 것 (시각은 둘 다 적었을 때만 견줘요)
  const reversed = Boolean(f.atDay && f.foundDay && (f.foundDay < f.atDay || (f.foundDay === f.atDay && f.at && f.found && f.found < f.at)));
  const wrong = future ? "오늘보다 뒤 날짜는 고를 수 없어요" : reversed ? "발견이 발생보다 빨라요. 날짜와 시각을 다시 봐 주세요" : "";
  const ready = Boolean(f.type && f.elderId) && !wrong;
  // 날짜와 시각 한 묶음. 시각만 적으면 날짜는 오늘로 채워서 보여 줘요
  const when = (id: string, title: string, dk: "atDay" | "foundDay", tk: "at" | "found") => (
    <div className="fr" role="group" aria-label={title}><span className="flab">{title} <span className="by-sw">전담복지사가 채워요</span></span>
      <div className="dt-q">{([["오늘", today], ["어제", yesterday], ["모름", ""]] as const).map(([k, d]) => <button key={k} type="button" aria-pressed={f[dk] === d} className={f[dk] === d ? "on" : ""} onClick={() => setF((x) => ({ ...x, [dk]: d, ...(d ? {} : { [tk]: "" }) }))}>{k}</button>)}</div>
      <div className="dt-i"><input id={`${id}-day`} aria-label={`${title} 날짜`} type="date" max={today} value={f[dk]} onChange={(ev) => set(dk, ev.target.value)} />
        <input id={id} aria-label={`${title} 시각`} type="time" value={f[tk]} onChange={(ev) => { const t = ev.target.value; setF((x) => ({ ...x, [tk]: t, [dk]: x[dk] || (t ? today : "") })); }} /></div></div>
  );

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => { if (ev.key === "Escape" && !dirty) onClose(); };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, [onClose, dirty]);

  return (
    <div className="modal-bg" onClick={(ev) => { if (ev.target === ev.currentTarget && !dirty) onClose(); }}>
      <div className="modal reg" ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="reg-t">
        <div className="m-head"><div><div className="muted">{elderId ? "어르신 상세에서 [긴급으로 올리기]" : "전화로 먼저 보고받은 긴급"}</div><h2 id="reg-t">긴급 직접 등록</h2></div>
          <button className="ghost" onClick={onClose}>닫기 ✕</button></div>
        <div className="m-warn"><b>시스템은 신고·보고를 대신하지 않습니다.</b> 카드를 만들어 기록만 남겨요. 카드에는 &ldquo;전담사 등록&rdquo;이 표시돼요.</div>
        <div className="m-body">
          <div className="fg">
            <div className="fr wide"><span className="flab">① 종류 <small>긴급 11가지 중 하나</small></span>
              <div className="rg">{EMERGENCY_TYPES.map((t) => <label key={t} className="rb"><input type="radio" name="reg-type" checked={f.type === t} onChange={() => set("type", t)} />{t}</label>)}</div></div>
            {f.type === "학대 의심" && <div className="fr wide"><div className="reg-note">학대가 의심되면 신고가 먼저예요 (1577-1389, 위급하면 112·119). 판정은 노인보호전문기관이 해요.</div></div>}
            <div className="fr wide"><label htmlFor="reg-elder">② 어르신</label>
              <select id="reg-elder" value={f.elderId} onChange={(ev) => set("elderId", ev.target.value)}>
                <option value="">어르신을 골라요</option>
                {elders.map((e) => <option key={e.id} value={e.id}>{nameOf(e.id)} ({e.id}) · {e.dong} · 생활지원사 {e.worker}</option>)}
              </select></div>
            {when("reg-at", "③ 발생 일시", "atDay", "at")}
            {when("reg-found", "발견 일시", "foundDay", "found")}
            {wrong ? <p className="fr wide dt-err" role="alert">{wrong}</p> : <small className="fr wide dt-hint">시각을 모르면 날짜만 골라도 돼요 · 모르는 것은 제13호 &ldquo;전화로 물어볼 것&rdquo;에 나와요</small>}
            <div className="fr"><span className="flab">장소 <span className="by-sw">전담복지사가 채워요</span></span>
              <div className="rg">{(["집 안", "집 밖"] as const).map((p) => <label key={p} className="rb"><input type="radio" name="reg-place" checked={f.place === p} onChange={() => set("place", p)} />{p}</label>)}
                <label className="rb"><input type="radio" name="reg-place" checked={f.place === ""} onChange={() => set("place", "")} />모름</label></div></div>
            <div className="fr"><label htmlFor="reg-finder">최초 발견자 <span className="by-sw">전담복지사가 채워요</span></label><input id="reg-finder" value={f.finder} placeholder="예: 생활지원사, 이웃, 보호자" onChange={(ev) => set("finder", ev.target.value)} /></div>
            <div className="fr wide"><label htmlFor="reg-note">전화로 들은 내용 (선택)</label><textarea id="reg-note" rows={3} value={f.note} placeholder="예: 생활지원사가 전화로 '방문했더니 쓰러져 계셔서 119 불렀다'고 알림" onChange={(ev) => set("note", ev.target.value)} /></div>
          </div>
        </div>
        <div className="m-foot">
          <button className="btn" onClick={onClose}>취소</button>
          <button className="btn pri" style={{ flex: 1 }} disabled={!ready || busy} onClick={async () => { setBusy(true); await onSave(f); setBusy(false); }}>{busy ? "저장하는 중…" : ready ? "긴급 칸에 카드 만들기" : wrong ? "날짜를 다시 봐 주세요" : "종류와 어르신을 골라요"}</button>
        </div>
      </div>
    </div>
  );
}
