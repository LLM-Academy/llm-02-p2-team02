"use client";
// 녹음 → 재훈 /api/transcribe (Deepgram) → 글자. useSpeech 와 같은 모양으로 써요 (진짜 연결일 때만).
// 재훈 components/Recorder.tsx 를 옮겼어요: 목표 30초, 90초가 되면 저절로 멈춰요. 어르신 대화는 녹음하지 않아요 (방문 뒤 메모만).
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

const LIMIT = 90;
const WAIT_MS = 45_000; // 글로 바꾸기를 기다리는 시간
/** 받아 적은 글을 지금 칸에 있는 글 뒤에 붙여요. 녹음하는 동안 손으로 쓴 글이 지워지지 않게 "지금 글"을 받아서 써요 */
export type OnText = (add: (now: string) => string) => void;
const noop = () => () => {};
const canRecord = () => Boolean(navigator.mediaDevices?.getUserMedia) && typeof MediaRecorder !== "undefined";

export function useRecorder() {
  const supported = useSyncExternalStore(noop, canRecord, () => false);
  const [listening, setListening] = useState(false);
  const [sending, setSending] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const [unsure, setUnsure] = useState<string[]>([]);
  const rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const turn = useRef(0); // 화면을 떠나면 번호가 바뀌어요 → 앞 어르신에게 한 말이 다음 어르신 메모에 들어가지 않아요
  const kept = useRef<{ audio: Blob; onText: OnText } | null>(null); // 글로 못 바꾼 녹음 (이 화면에 있는 동안만)
  const [canRetry, setCanRetry] = useState(false);

  const clear = () => { if (timer.current) clearInterval(timer.current); timer.current = null; };
  const stop = useCallback(() => { clear(); setListening(false); if (rec.current?.state === "recording") rec.current.stop(); }, []);

  const send = useCallback(async (audio: Blob, onText: OnText) => {
    const my = turn.current, here = () => my === turn.current;
    setSending(true); setError(""); setCanRetry(false); kept.current = null;
    const failed = (text: string) => { if (!here()) return; kept.current = { audio, onText }; setCanRetry(true); setError(text); };
    try {
      const res = await fetch("/api/transcribe", { method: "POST", headers: { "Content-Type": audio.type }, body: audio, signal: AbortSignal.timeout(WAIT_MS) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { failed(data.error || "글로 바꾸지 못했어요. 다시 해 보거나 글로 적어 주세요."); return; }
      if (!here()) return;
      onText((now) => (now.trim() ? `${now.trim()} ${data.text}` : data.text));
      setUnsure(Array.isArray(data.unsure) ? data.unsure : []);
    } catch (err) {
      failed((err as Error)?.name === "TimeoutError" ? "글로 바꾸는 데 너무 오래 걸려서 멈췄어요." : "서버에 연결하지 못했어요. 인터넷을 확인해 주세요.");
    } finally { if (here()) setSending(false); }
  }, []);
  /** 글로 못 바꾼 녹음을 다시 보내요 */
  const retry = useCallback(() => { const k = kept.current; if (k) void send(k.audio, k.onText); }, [send]);
  /** 녹음을 버려요 (다른 화면이나 다른 어르신으로 넘어갈 때) */
  const cancel = useCallback(() => {
    turn.current += 1; kept.current = null; setCanRetry(false); setSending(false); setError("");
    stop();
  }, [stop]);

  const start = useCallback(async (onText: OnText) => {
    if (rec.current?.state === "recording" || sending) return;
    const my = turn.current;
    setError(""); setUnsure([]); setCanRetry(false); kept.current = null;
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { setError("마이크를 쓸 수 없어요. 마이크를 허용하거나 글로 적어 주세요."); return; }
    if (my !== turn.current) { stream.getTracks().forEach((t) => t.stop()); return; } // 마이크 허락을 기다리는 사이에 화면을 떠났어요
    const type = ["audio/webm;codecs=opus", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
    const r = new MediaRecorder(stream, { mimeType: type, audioBitsPerSecond: 32_000 });
    const parts: Blob[] = [];
    r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    r.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      if (rec.current === r) rec.current = null;
      if (my !== turn.current) return; // 떠난 화면의 녹음은 보내지 않아요
      void send(new Blob(parts, { type: r.mimeType || "audio/webm" }), onText);
    };
    rec.current = r;
    r.start();
    setSeconds(0); setListening(true);
    timer.current = setInterval(() => setSeconds((s) => { if (s + 1 >= LIMIT) stop(); return s + 1; }), 1000);
  }, [send, sending, stop]);

  // 화면을 떠나면 마이크를 꺼요
  useEffect(() => () => { turn.current += 1; clear(); rec.current?.stream.getTracks().forEach((t) => t.stop()); }, []);

  return { supported, listening, sending, error, seconds, unsure, canRetry, start, stop, cancel, retry, setError };
}
