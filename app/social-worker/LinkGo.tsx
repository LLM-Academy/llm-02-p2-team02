"use client";
// 이름 오른쪽의 [연계 추천] 버튼 (혜림 12/16): 평소에는 흑백 유리, 마우스가 가까이 오면 전원이 켜지듯 연보라 빛이 들어와 은은하게 움직여요
// 모양은 screens.css 의 .nx-go. 마우스가 없는 기기(휴대폰·태블릿)와 키보드로 고른 때는 켜진 모양이에요
import { useEffect, useRef } from "react";
import { Auri } from "./Auri";

const NEAR = 90, FAR = 120; // 켜지는 거리 · 꺼지는 거리 (px). 둘을 다르게 둬서 경계에서 깜빡이지 않아요

export default function LinkGo({ fresh, onClick }: { fresh: boolean; onClick: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const move = (ev: PointerEvent) => {
      if (ev.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect(), away = Math.hypot(Math.max(r.left - ev.clientX, 0, ev.clientX - r.right), Math.max(r.top - ev.clientY, 0, ev.clientY - r.bottom));
      el.classList.toggle("lit", away <= (el.classList.contains("lit") ? FAR : NEAR));
    };
    const off = () => el.classList.remove("lit");
    window.addEventListener("pointermove", move, { passive: true }); document.documentElement.addEventListener("pointerleave", off);
    return () => { window.removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", off); };
  }, []);
  return (
    <button ref={ref} className="nx-go" onClick={onClick}><Auri className="nx-bot" />
      <b>연계 추천<i className="ai-mini">AI</i>{fresh && <span className="activity-dot w03" aria-label="새 추천" />}</b><small>같이 찾아 줄게요</small><i aria-hidden="true">›</i></button>
  );
}
