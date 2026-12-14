"use client";
// 녹음 → 재훈 /api/transcribe (Deepgram) → 글자. useSpeech 와 같은 모양으로 써요 (진짜 연결일 때만).
// 재훈 components/Recorder.tsx 를 옮겼어요: 목표 30초, 90초가 되면 저절로 멈춰요. 어르신 대화는 녹음하지 않아요 (방문 뒤 메모만).
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

const LIMIT = 90;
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

  const clear = () => { if (timer.current) clearInterval(timer.current); timer.current = null; };
  const stop = useCallback(() => { clear(); setListening(false); if (rec.current?.state === "recording") rec.current.stop(); }, []);

  /** base: 이미 적힌 글 (뒤에 이어 붙여요) */
  const start = useCallback(async (base: string, onText: (t: string) => void) => {
    if (rec.current?.state === "recording" || sending) return;
    setError(""); setUnsure([]);
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { setError("마이크를 쓸 수 없어요. 마이크를 허용하거나 글로 적어 주세요."); return; }
    const type = ["audio/webm;codecs=opus", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
    const r = new MediaRecorder(stream, { mimeType: type, audioBitsPerSecond: 32_000 });
    const parts: Blob[] = [];
    r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    r.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      rec.current = null;
      const audio = new Blob(parts, { type: r.mimeType || "audio/webm" });
      setSending(true);
      try {
        const res = await fetch("/api/transcribe", { method: "POST", headers: { "Content-Type": audio.type }, body: audio });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) { setError(data.error || "글로 바꾸지 못했어요. 글로 적어 주세요."); return; }
        onText(base.trim() ? `${base.trim()} ${data.text}` : data.text);
        setUnsure(Array.isArray(data.unsure) ? data.unsure : []);
      } catch { setError("서버에 연결하지 못했어요. 인터넷을 확인해 주세요."); }
      finally { setSending(false); }
    };
    rec.current = r;
    r.start();
    setSeconds(0); setListening(true);
    timer.current = setInterval(() => setSeconds((s) => { if (s + 1 >= LIMIT) stop(); return s + 1; }), 1000);
  }, [sending, stop]);

  // 화면을 떠나면 마이크를 꺼요
  useEffect(() => () => { clear(); rec.current?.stream.getTracks().forEach((t) => t.stop()); }, []);

  return { supported, listening, sending, error, seconds, unsure, start, stop, setError };
}
