"use client";
// 크롬 음성 인식 (Web Speech API). 신은혜 정리 12/9: 지원하지 않는 브라우저에서는 버튼을 숨기고 글 입력만.
// - localhost 또는 https 에서만 돼요. 크롬은 소리를 구글 서버로 보내 글로 바꿔요.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { OnText } from "./useRecorder";

type SRResult = { 0: { transcript: string } };
type SREvent = { results: ArrayLike<SRResult> };
type SR = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: SREvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void;
};
type SRCtor = new () => SR;

export const SPEECH_ERRORS: Record<string, string> = {
  "not-allowed": "마이크 권한이 꺼져 있어요. 주소창 왼쪽 자물쇠 → 마이크 → 허용을 누르거나, 글로 입력해 주세요.",
  "service-not-allowed": "이 브라우저에서는 음성 인식을 쓸 수 없어요. 키보드 마이크나 글로 입력해 주세요.",
  "audio-capture": "마이크를 찾지 못했어요. 키보드 마이크나 글로 입력해 주세요.",
  network: "음성 인식에 인터넷 연결이 필요해요. 글로 입력해 주세요.",
  "no-speech": "말소리가 들리지 않았어요. 휴대폰을 입 가까이 대고 다시 눌러 주세요.",
};

const noop = () => () => {};
const hasSpeech = () => {
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
};

export function useSpeech() {
  // 서버에서 그릴 때는 false, 브라우저에서 실제 지원 여부로 바뀌어요
  const supported = useSyncExternalStore(noop, hasSpeech, () => false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const [seconds, setSeconds] = useState(0);
  const rec = useRef<SR | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const clear = () => { if (timer.current) clearInterval(timer.current); timer.current = null; };

  const stop = useCallback(() => {
    const r = rec.current; rec.current = null; clear(); setListening(false);
    if (r) { try { r.stop(); } catch { /* 이미 멈춤 */ } }
  }, []);

  /** 받아 적은 글은 이미 적힌 글 뒤에 이어 붙여요 */
  const start = useCallback((onText: OnText) => {
    stop();
    const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;
    const r = new Ctor(); rec.current = r;
    r.lang = "ko-KR"; r.continuous = true; r.interimResults = true;
    let before = ""; // 바로 앞에 적어 준 글: 말이 이어지면 그 부분만 새 글로 바꿔요 (손으로 쓴 글은 그대로)
    r.onresult = (e) => {
      if (rec.current !== r) return;
      let s = ""; for (let i = 0; i < e.results.length; i++) s += e.results[i][0].transcript;
      const old = before, next = s.trim(); before = next;
      onText((now) => { const at = old ? now.lastIndexOf(old) : -1; return at >= 0 ? now.slice(0, at) + next + now.slice(at + old.length) : now.trim() ? `${now.trim()} ${next}` : next; });
    };
    r.onerror = (e) => { if (e.error !== "aborted") setError(SPEECH_ERRORS[e.error] || `음성 인식이 멈췄어요 (${e.error}). 글로 입력해 주세요.`); };
    r.onend = () => { if (rec.current === r) { rec.current = null; clear(); setListening(false); } };
    try { r.start(); } catch { rec.current = null; return; }
    setError(""); setListening(true); setSeconds(0);
    timer.current = setInterval(() => setSeconds((s) => s + 1), 1000);
  }, [stop]);

  useEffect(() => () => stop(), [stop]);

  return { supported, listening, error, seconds, start, stop, setError };
}
