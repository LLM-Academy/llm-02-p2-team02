"use client";
// 생활지원사 첫 화면 앞의 인사 화면 (혜림 12/15)
// 아우리가 나타나 김을 불면 무늬가 어두워지고, 그 위에 흰 손글씨로 인사말이 이어 써져요.
// - /caregiver 를 열 때마다 한 번 나와요. [건너뛰기]나 [시작하기]를 누르면 메인 화면이 보여요.
// - "움직임 줄이기"를 켠 기기에서는 다 써진 모습이 바로 나와요.
// - 글씨 획은 greetingScript.ts, 꾸밈과 시간은 greeting.css 에 있어요.
import { useLayoutEffect, useState, type CSSProperties } from "react";
import { writeLine } from "./greetingScript";
import "./greeting.css";

const START = 2.2, WRITE = 4.8, LIFT = 45; // 쓰기 시작하는 때(초) · 쓰는 시간(초) · 획 사이에 펜을 떼는 틈
const LINES = [{ text: "안녕하세요.", y: 0, scale: 0.27, pen: 18 }, { text: "기록을 도울게요", y: 104, scale: 0.205, pen: 19 }];
const strokes = LINES.flatMap((l) => writeLine(l.text).map((s) => ({ d: s.d, pen: l.pen, cost: s.len * l.scale + LIFT * l.scale, t: `translate(${(195 + s.x * l.scale).toFixed(1)} ${l.y}) scale(${l.scale})` })));
const total = strokes.reduce((s, x) => s + x.cost, 0);
const timed = strokes.map((s, i) => ({ ...s, at: START + (strokes.slice(0, i).reduce((a, x) => a + x.cost, 0) / total) * WRITE, took: (s.cost / total) * WRITE * 0.9 }));
const sec = (v: number) => `${v.toFixed(2)}s`;

export default function Greeting() {
  const [open, setOpen] = useState(true);
  // 다른 화면으로 나가도 이 화면의 상태가 남아 있어서, 나갈 때 다시 켜 둬요. 그래야 돌아왔을 때 인사가 또 나와요 (혜림 12/16)
  useLayoutEffect(() => () => setOpen(true), []);
  if (!open) return null;
  const done = () => setOpen(false);
  return (
    <section className="gr" role="dialog" aria-modal="true" aria-label="인사 화면" style={{ "--gr-end": sec(START + WRITE) } as CSSProperties}>
      <h2 className="sr-only">안녕하세요. 기록을 도울게요</h2>
      {/* 흐린 물결무늬 (보라 계열) */}
      <svg className="gr-bg" viewBox="0 0 390 844" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="gr-base" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stopColor="#6D5BD6" /><stop offset=".5" stopColor="#7A4FC6" /><stop offset="1" stopColor="#4A2496" /></linearGradient>
          <filter id="gr-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="34" /></filter>
          <filter id="gr-blur2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16" /></filter>
        </defs>
        <rect width="390" height="844" fill="url(#gr-base)" />
        <g filter="url(#gr-blur)">
          <ellipse cx="60" cy="30" rx="170" ry="90" fill="#8C8BEB" />
          <ellipse cx="96" cy="236" rx="78" ry="66" fill="#E3A2DC" />
          <ellipse cx="344" cy="196" rx="104" ry="96" fill="#3A21A0" />
          <ellipse cx="40" cy="440" rx="120" ry="90" fill="#8A7CE6" />
          <path d="M430 330C330 380 250 470 110 500C40 515 -20 500 -50 520L-50 590C60 600 200 590 300 520C360 480 400 440 440 420z" fill="#D98FD6" />
          <ellipse cx="350" cy="600" rx="110" ry="80" fill="#6B57D2" />
          <ellipse cx="60" cy="800" rx="150" ry="90" fill="#34178A" />
        </g>
        <g filter="url(#gr-blur2)" fill="none" strokeLinecap="round">
          <path d="M-30 560C30 600 60 700 150 740C240 776 320 730 430 690" stroke="#F0B7E6" strokeWidth="64" opacity=".8" />
          <path d="M-30 640C40 690 90 790 200 806C290 818 350 780 430 750" stroke="#40209A" strokeWidth="40" opacity=".75" />
          <path d="M-20 520C60 540 170 530 260 470C320 430 360 380 420 360" stroke="#4A2AA8" strokeWidth="20" opacity=".5" />
        </g>
      </svg>
      <i className="gr-dim" aria-hidden="true" />
      <button className="gr-skip" onClick={done}>건너뛰기</button>
      <svg className="gr-text" viewBox="0 0 390 190" aria-hidden="true">
        {timed.map((s, i) => (
          <g key={i} transform={s.t}><path d={s.d} pathLength={1} strokeWidth={s.pen} style={{ animationDelay: sec(s.at), animationDuration: sec(Math.max(0.05, s.took)) }} /></g>
        ))}
      </svg>
      <div className="gr-stage" aria-hidden="true">
        <span className="gr-puff" /><span className="gr-puff b" /><span className="gr-puff c" />
        <picture className="gr-bot">
          <source srcSet="/ai-bot-still.webp" media="(prefers-reduced-motion: reduce)" />
          <img src="/ai-bot.webp" alt="" width={190} height={190} />
        </picture>
      </div>
      <button className="gr-go" onClick={done}>시작하기</button>
    </section>
  );
}
