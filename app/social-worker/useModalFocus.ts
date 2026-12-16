"use client";
import { useEffect, useRef } from "react";

const CAN = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

/** 창이 열리면 초점을 창 안에 두고, Tab을 눌러도 뒤 화면으로 나가지 않게 해요. 닫으면 열기 전 자리로 돌아가요.
 *  뒤에 가려진 다른 어르신의 단추가 눌려서 서류가 바뀌던 문제를 막아요 (12/16) */
export function useModalFocus<T extends HTMLElement>() {
  const box = useRef<T>(null);
  useEffect(() => {
    const el = box.current, before = document.activeElement as HTMLElement | null;
    if (!el) return;
    if (!el.contains(before)) el.focus();
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key !== "Tab") return;
      const list = [...el.querySelectorAll<HTMLElement>(CAN)].filter((x) => x.offsetParent !== null);
      const first = list[0], last = list.at(-1), now = document.activeElement;
      if (!first || !last) { ev.preventDefault(); return; }
      if (!el.contains(now) || (ev.shiftKey && (now === first || now === el))) { ev.preventDefault(); (ev.shiftKey ? last : first).focus(); }
      else if (!ev.shiftKey && now === last) { ev.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", onKey, true);
    return () => { window.removeEventListener("keydown", onKey, true); if (before?.isConnected) before.focus(); };
  }, []);
  return box;
}
