"use client";

import { useEffect, useRef, useState } from "react";

const GOAL = 30; // 목표 (팀 결정: 30초 메모)
const LIMIT = 90; // 이때 자동으로 멈춰요

type Props = { disabled: boolean; onActive: (active: boolean) => void; onText: (text: string, unsure: string[]) => void; onError: (message: string) => void };

export default function Recorder({ disabled, onActive, onText, onError }: Props) {
  const [state, setState] = useState<"idle" | "starting" | "recording" | "sending">("idle");
  const [seconds, setSeconds] = useState(0);
  const recorder = useRef<MediaRecorder | null>(null);

  // 녹음하고 글로 바꾸는 동안 어르신·방문일을 바꾸면 다른 어르신 메모에 붙어요
  useEffect(() => onActive(state !== "idle"), [state, onActive]);

  useEffect(() => {
    if (state !== "recording") return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [state]);

  useEffect(() => {
    if (seconds >= LIMIT && recorder.current?.state === "recording") recorder.current.stop();
  }, [seconds]);

  // 화면을 떠나면 마이크를 꺼요
  useEffect(() => () => recorder.current?.stream.getTracks().forEach((t) => t.stop()), []);

  async function start() {
    onError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      onError("이 브라우저에서는 녹음할 수 없어요. 아래 칸에 글로 적어 주세요.");
      return;
    }
    setState("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ["audio/webm;codecs=opus", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
      const rec = new MediaRecorder(stream, { mimeType: type, audioBitsPerSecond: 32_000 });
      const parts: Blob[] = [];
      rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        send(new Blob(parts, { type: rec.mimeType || "audio/webm" }));
      };
      recorder.current = rec;
      setSeconds(0);
      rec.start();
      setState("recording");
    } catch {
      setState("idle");
      onError("마이크를 쓸 수 없어요. 마이크를 허용하거나 아래 칸에 글로 적어 주세요.");
    }
  }

  async function send(audio: Blob) {
    setState("sending");
    try {
      const res = await fetch("/api/transcribe", { method: "POST", headers: { "Content-Type": audio.type }, body: audio });
      const data = await res.json();
      if (res.ok) onText(data.text, data.unsure);
      else onError(data.error);
    } catch {
      onError("서버에 연결하지 못했어요. 인터넷을 확인해 주세요.");
    } finally {
      setState("idle");
    }
  }

  if (state === "recording")
    return (
      <button type="button" className="btn mic on" onClick={() => recorder.current?.stop()}>
        ■ 다 말했어요 <span className="num">({seconds}초 / {GOAL}초)</span>
      </button>
    );
  return (
    <button type="button" className="btn pri mic" onClick={start} disabled={disabled || state !== "idle"}>
      {state === "sending" ? "글로 바꾸는 중…" : state === "starting" ? "마이크 켜는 중…" : "🎤 눌러서 말하기"}
    </button>
  );
}
