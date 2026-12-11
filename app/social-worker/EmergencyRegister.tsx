"use client";
// [긴급 직접 등록] 창 (B 요구사항 A, 12/11)
// 전화로 먼저 보고받은 긴급(사망·사고·종사자 안전 위협·실종·연락 두절 등)은 생활지원사 메모가 늦거나 없을 수 있어서
// 전담복지사가 직접 카드를 만들어요. 상세의 [긴급으로 올리기]도 이 창을 어르신이 채워진 채로 열어요.
// 발생·발견 시각, 장소, 최초 발견자는 생활지원사 화면에서 받지 않고 여기서 전담복지사가 채워요.
import { useEffect, useState } from "react";
import { EMERGENCY_TYPES, nameOf } from "@/lib/mock";
import type { Elder, RegisterInput } from "@/lib/types";

type Props = { elders: Elder[]; elderId: string | null; from: string | null; onClose: () => void; onSave: (input: RegisterInput) => void };

export default function EmergencyRegister({ elders, elderId, from, onClose, onSave }: Props) {
  const [f, setF] = useState<RegisterInput>({ elderId: elderId ?? "", type: "", note: from ?? "", at: "", found: "", place: "", finder: "" });
  const set = <K extends keyof RegisterInput>(k: K, v: RegisterInput[K]) => setF((x) => ({ ...x, [k]: v }));
  const ready = Boolean(f.type && f.elderId);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => { if (ev.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="modal-bg" onClick={(ev) => { if (ev.target === ev.currentTarget) onClose(); }}>
      <div className="modal reg" role="dialog" aria-modal="true" aria-labelledby="reg-t">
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
            <div className="fr"><label htmlFor="reg-at">③ 발생 시각 <span className="by-sw">전담복지사가 채워요</span></label><input id="reg-at" type="time" value={f.at} onChange={(ev) => set("at", ev.target.value)} /><small>모르면 비워 둬요 · 제13호 &ldquo;전화로 물어볼 것&rdquo;에 나와요</small></div>
            <div className="fr"><label htmlFor="reg-found">발견 시각 <span className="by-sw">전담복지사가 채워요</span></label><input id="reg-found" type="time" value={f.found} onChange={(ev) => set("found", ev.target.value)} /></div>
            <div className="fr"><span className="flab">장소 <span className="by-sw">전담복지사가 채워요</span></span>
              <div className="rg">{(["집 안", "집 밖"] as const).map((p) => <label key={p} className="rb"><input type="radio" name="reg-place" checked={f.place === p} onChange={() => set("place", p)} />{p}</label>)}
                <label className="rb"><input type="radio" name="reg-place" checked={f.place === ""} onChange={() => set("place", "")} />모름</label></div></div>
            <div className="fr"><label htmlFor="reg-finder">최초 발견자 <span className="by-sw">전담복지사가 채워요</span></label><input id="reg-finder" value={f.finder} placeholder="예: 생활지원사, 이웃, 보호자" onChange={(ev) => set("finder", ev.target.value)} /></div>
            <div className="fr wide"><label htmlFor="reg-note">전화로 들은 내용 (선택)</label><textarea id="reg-note" rows={3} value={f.note} placeholder="예: 생활지원사가 전화로 '방문했더니 쓰러져 계셔서 119 불렀다'고 알림" onChange={(ev) => set("note", ev.target.value)} /></div>
          </div>
        </div>
        <div className="m-foot">
          <button className="btn" onClick={onClose}>취소</button>
          <button className="btn pri" style={{ flex: 1 }} disabled={!ready} onClick={() => onSave(f)}>{ready ? "긴급 칸에 카드 만들기" : "종류와 어르신을 골라요"}</button>
        </div>
      </div>
    </div>
  );
}
