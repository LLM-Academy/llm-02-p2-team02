// 1장면과 2장면 사이 · 아우리 서비스 소개 (약 13초) · 만드는 사람: 해나 (다른 사람은 고치지 않아요)
// 같은 글이 화면에 크게 나와서 자막은 끄고, 글자가 해설과 같은 때에 나와요. 아우리가 나타나 말을 받고, 먼저 챙길 일을 알려 주고, 이름으로 끝나요.
// 아우리는 앱 캐릭터(ai-bot)와 같은 모양·색으로 다시 그린 그림이에요. 크게 봐도 선명해요.
import React from 'react';
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, interpolate, Easing } from 'remotion';
import { C, Source, ease } from './공통.jsx';

export const timing = { lead: 2.9, gaps: [1.94, 1.04], tail: 0.7, caption: false };

const BRAND = '#5A31AE';
// 아래 시간은 해설에 맞춘 프레임이에요. "생활지원사가 말하면"이 48, 다음 문장이 160에 시작해요 (화면 프레임 - 82). 인사 "안녕, 난 아우리!"는 휴대폰 화면에서 먼저 나와요
const L1 = 48, L2 = 160, say = (line, sec) => line + Math.round(sec * 20); // sec = 음성 파일 속 초 (1.5배라서 1초가 20프레임)
const TALK = L1, CATCH = 67, CARD = say(L1, 2.55), NAME = 152; // 말하면 / 받아서 물들기 / 알림 / 이름
const POPS = [30, 40, 50]; // 말풍선이 나오는 때
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const mix = (p, a, b) => a + (b - a) * p;
/** 살짝 튀어 올랐다가 멈추는 움직임 (0→1) */
const pop = (f, at, n = 13) => interpolate(f, [at, at + n], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.9)) });

/* ---------- 아우리 ---------- */
const blob = (t) => {
  const pts = Array.from({ length: 120 }, (_, k) => {
    const a = (k / 120) * Math.PI * 2;
    const r = 78 * (1 + 0.13 * Math.cos(5 * a + 0.6 + 0.35 * Math.sin(t * 1.7)) + 0.08 * Math.sin(3 * a + t * 1.3) + 0.06 * Math.cos(2 * a - t * 0.9));
    return `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 + r * Math.sin(a)).toFixed(2)}`;
  });
  return `M${pts.join('L')}Z`;
};
export const Auri = ({ cx, cy, size, t, look = 0, blink = 0, sx = 1, sy = 1, rot = 0, shadow = 1 }) => {
  const d = blob(t);
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" style={{ position: 'absolute', left: cx - size / 2, top: cy - size / 2, overflow: 'visible', transform: `rotate(${rot}deg) scale(${sx}, ${sy})`, filter: shadow ? `drop-shadow(0 ${size * 0.05}px ${size * 0.06}px rgba(98,70,190,${0.28 * shadow}))` : 'none' }}>
      <defs>
        <linearGradient id="au-b" x1="0" y1=".35" x2="1" y2=".6"><stop offset="0" stopColor="#C3C9FA" /><stop offset=".5" stopColor="#DCCBF8" /><stop offset="1" stopColor="#F8CDEB" /></linearGradient>
        <linearGradient id="au-h" x1=".1" y1="0" x2=".9" y2="1"><stop offset=".05" stopColor="#fff" /><stop offset=".36" stopColor="#fff" stopOpacity="0" /><stop offset=".7" stopColor="#fff" stopOpacity="0" /><stop offset=".95" stopColor="#fff" /></linearGradient>
        <filter id="au-s" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.6" /></filter>
        <clipPath id="au-c"><path d={d} /></clipPath>
      </defs>
      <path d={d} fill="url(#au-b)" />
      <g clipPath="url(#au-c)">
        <path d={d} fill="none" stroke="#A79BF0" strokeWidth="5" opacity=".45" filter="url(#au-s)" />
        <path d={d} fill="none" stroke="url(#au-h)" strokeWidth="11" filter="url(#au-s)" transform="translate(100 100) scale(.94) translate(-100 -100)" />
      </g>
      <g transform={`translate(${look * 9} ${Math.abs(look) * -1.5})`}>
        {[82, 118].map((x) => <ellipse key={x} cx={x} cy="100" rx="5.6" ry={Math.max(0.9, 5.6 * (1 - blink))} fill="#2A1640" />)}
        <path d="M91 108.5 C92.5 117.5 107.5 117.5 109 108.5" fill="none" stroke="#54217F" strokeWidth="4.2" strokeLinecap="round" />
      </g>
    </svg>
  );
};

/* ---------- 글자가 한 낱말씩 나와요 ---------- */
export const Words = ({ words, at, gap = 4, style, f: own }) => {
  const now = useCurrentFrame(), f = own ?? now;
  return <div style={{ whiteSpace: 'nowrap', ...style }}>{words.map(([w, color], k) => {
    const s = Array.isArray(at) ? at[k] : at + k * gap, p = ease(f, s, s + 9); // at을 배열로 주면 낱말마다 때를 정해요
    return <span key={k} style={{ display: 'inline-block', color, marginRight: k < words.length - 1 ? '.26em' : 0, opacity: p, filter: p < 1 ? `blur(${(1 - p) * 10}px)` : 'none', transform: `translateY(${(1 - p) * 26}px)` }}>{w}</span>;
  })}</div>;
};

/* ---------- 생활지원사의 말 (보여 주기 위한 예시 문장, 가상) ---------- */
const SAYS = [['점심을 반쯤 남기셨어요', 800, 310], ['서너 숟갈만 드셨어요', 920, 495], ['오늘은 거의 안 드셨어요', 800, 680]];
const Bubble = ({ f, k, to }) => {
  const [text, x, y] = SAYS[k], p = pop(f, POPS[k]);
  const g = interpolate(f, [CATCH + k * 2, CATCH + 10 + k * 2], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) }); // 아우리에게 빨려 들어가요
  if (p <= 0 || g >= 1) return null;
  return (
    <div style={{ position: 'absolute', left: x, top: y, height: 136, display: 'flex', alignItems: 'center', padding: '0 54px', borderRadius: '68px 68px 68px 18px', background: k === 2 ? C.cg : '#FFE7D8', color: k === 2 ? '#fff' : C.ink, fontSize: 62, fontWeight: 800, letterSpacing: -2.5, whiteSpace: 'nowrap', transformOrigin: '0 100%', transform: `translate(${(to.x - x) * g}px, ${(to.y - y - 136) * g}px) scale(${p * (1 - 0.92 * g)})`, opacity: 1 - 0.5 * g }}>{text}</div>
  );
};

function Main() {
  const real = useCurrentFrame(), hi = real >= RISE && real < RISE + HELLO; // 인사 화면이 나오는 동안 아래 시간은 멈춰요
  const f = real < RISE ? Math.min(real, 24) : hi ? 24 : real - RISE - HELLO + 24, t = real / 30;
  // 아우리가 있는 자리: 크게 등장 → 왼쪽에서 듣기 → 알림 속 → 이름 옆
  const at = [0, 13, 24, 38, CATCH + 3, CATCH + 14, CARD - 6, CARD + 4, NAME, NAME + 15]; // 물들 때 작아져서 글자를 가리지 않아요
  const key = (v) => interpolate(f, at, v, { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const back = real >= RISE, cx = hi ? mix(ease(real, RISE, RISE + 12), 960, SPOT[0]) : key([960, 960, back ? SPOT[0] : 960, 440, 440, 510, 510, 510, 510, 960]), cy = hi ? mix(ease(real, RISE, RISE + 12), 880, SPOT[1]) : key([1400, 900, back ? SPOT[1] : 880, 540, 540, 630, 630, 600, 600, 270]), size = hi ? mix(ease(real, RISE, RISE + 12), 1500, SPOT[2]) : key([1500, 1500, back ? SPOT[2] : 1500, 520, 520, 340, 340, 210, 210, 330]);
  // 말풍선이 나올 때마다, 또 말을 받을 때 통통 튀어요
  const hit = (a, n, k) => (f >= a && f < a + n ? Math.sin(((f - a) / n) * Math.PI) * k : 0);
  const bounce = POPS.reduce((s, a) => s + hit(a, 10, 0.06), 0) + hit(CATCH + 6, 12, 0.18) + hit(NAME + 13, 10, 0.07) + hit(say(L2, 5.42), 14, 0.1) - hit(11, 9, 0.05);
  const blink = hit(17, 6, 1) + hit(70, 6, 1) + hit(140, 6, 1) + hit(NAME + 32, 6, 1);
  const look = interpolate(f, [24, 38, CATCH + 14, CATCH + 24, NAME, NAME + 12], [0, 1, 1, 0.5, 0.5, 0], clamp);
  // 보라색이 아우리에게서 퍼졌다가, 이름이 나올 때 걷혀요
  const flood = interpolate(f, [CATCH + 10, CATCH + 25], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const clear = ease(f, NAME - 2, NAME + 10);
  const card = pop(f, CARD, 14), out = 1 - ease(f, NAME - 6, NAME + 2), talkOut = 1 - ease(f, CATCH + 2, CATCH + 10);
  return (
    <>
      {/* 말하면 */}
      <div style={{ position: 'absolute', left: 800, top: 168, opacity: talkOut }}>
        <Words f={f} at={[TALK, say(L1, 0.95)]} words={[['생활지원사가', C.cg], ['말하면', C.ink]]} style={{ fontSize: 78, fontWeight: 900, letterSpacing: -4 }} />
      </div>

      {/* 화면이 보라색으로 물들어요 */}
      {flood > 0 && clear < 1 && <AbsoluteFill style={{ opacity: 1 - clear, clipPath: `circle(${flood * 1900}px at 440px 540px)`, background: 'radial-gradient(circle at 18% 20%, #B9B4FF 0%, transparent 48%), radial-gradient(circle at 88% 82%, #F0A9DE 0%, transparent 46%), linear-gradient(120deg, #8C7BF0, #7346CE)' }} />}

      {/* 먼저 챙길 일을 알려 줘요 */}
      {out > 0 && f >= CATCH + 14 && <div style={{ opacity: out }}>
        <Words f={f} at={[say(L1, 1.64), say(L1, 2.72), say(L1, 3.8)]} words={[['전담복지사에게', '#FFE9A8'], ['먼저 챙길 일을', '#fff'], ['알려 줘요', '#fff']]} style={{ position: 'absolute', left: 0, right: 0, top: 230, textAlign: 'center', fontSize: 88, fontWeight: 900, letterSpacing: -4 }} />
        <div style={{ position: 'absolute', left: 340, top: 450, width: 1240, height: 300, borderRadius: 64, background: 'rgba(255,255,255,.96)', boxShadow: '0 30px 80px rgba(50,20,110,.35)', opacity: Math.min(1, card * 1.4), transform: `scale(${0.82 + 0.18 * card})` }}>
          <div style={{ position: 'absolute', left: 46, top: 26, width: 248, height: 248, borderRadius: 58, background: 'linear-gradient(150deg, #8F72F7, #6238C6)' }} />
          <div style={{ position: 'absolute', left: 346, top: 62, whiteSpace: 'nowrap' }}>
            <div style={{ fontSize: 68, fontWeight: 900, letterSpacing: -3.5, lineHeight: 1.25 }}>식사량 변화를 확인해 주세요</div>
            <div style={{ display: 'inline-block', marginTop: 16, background: '#FDE8E6', color: C.red, fontSize: 46, fontWeight: 800, letterSpacing: -2, padding: '8px 28px', borderRadius: 99 }}>최근 4주 중 3주 나빠짐</div>
          </div>
        </div>
      </div>}

      {[0, 1, 2].map((k) => <Bubble key={k} f={f} k={k} to={{ x: 440, y: 600 }} />)}

      {!(real >= RISE + 12 && real < RISE + HELLO - 4) && <Auri cx={cx} cy={cy + Math.sin(t * 3) * size * 0.012} size={size} t={t * 1.5} look={look} blink={Math.min(1, blink)} sx={1 + bounce} sy={1 - bounce} rot={Math.sin(t * 2.2) * 3} shadow={f > CARD && f < NAME ? 0.5 : 1} />}

      {/* 이름 */}
      {f >= NAME && <>
        <Words f={f} at={[L2, say(L2, 0.93), say(L2, 1.66), say(L2, 2.95)]} words={[['생활지원사는', C.cg], ['말하고,', C.ink], ['전담사회복지사는', C.sw], ['판단하는', C.ink]]} style={{ position: 'absolute', left: 0, right: 0, top: 490, textAlign: 'center', fontSize: 78, fontWeight: 900, letterSpacing: -3.5 }} />
        <Words f={f} at={[say(L2, 4.1), say(L2, 5.42)]} words={[['돌봄 AI 서비스,', C.ink], ['아우리입니다', BRAND]]} style={{ position: 'absolute', left: 0, right: 0, top: 625, textAlign: 'center', fontSize: 132, fontWeight: 900, letterSpacing: -7 }} />
      </>}

      {f >= POPS[0] && f < NAME && <Source label="참고" color={flood > 0.8 ? '#EDE6FF' : C.sub}>말풍선과 알림 글은 이해를 돕는 예시예요 (가상 데이터)</Source>}
    </>
  );
}

/* ---------- 앱 인사 화면. 아우리가 작아지며 휴대폰 속 자리로 들어가요 (public/s1b/, 앱을 담은 것) ---------- */
const RISE = 30, HELLO = 76; // 아우리가 올라오는 때까지 · 인사 화면 길이 (프레임)
const SPOT = [959, 800, 208]; // 휴대폰 화면 속 아우리의 자리와 크기
const Hello = () => {
  const f = useCurrentFrame();
  const inn = ease(f, 3, 14), go = interpolate(f, [HELLO - 8, HELLO], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const full = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' };
  return (
    <div style={{ position: 'absolute', left: 960 - 225, top: 70, width: 450, height: 942, borderRadius: 66, overflow: 'hidden', border: '12px solid #1B1626', margin: -12, boxSizing: 'content-box', background: BRAND, boxShadow: '0 30px 70px rgba(50,30,70,.3)', opacity: inn * (1 - go), transform: `scale(${0.92 + 0.08 * inn})` }}>
      <Img src={staticFile('s1b/intro_last.png')} style={{ ...full, opacity: f >= 47 ? 1 : 0 }} />
      <Sequence durationInFrames={48} layout="none"><OffthreadVideo src={staticFile('s1b/intro.mp4')} playbackRate={2.3} muted style={full} /></Sequence>
    </div>
  );
};

export default function S1b() {
  return (
    <>
      <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 46%, #fff 40%, #F4EEFD 100%)' }} />
      <Sequence from={RISE} durationInFrames={HELLO} layout="none"><Hello /></Sequence>
      {/* 효과음: 올라올 때 뽀용 → 휴대폰 속으로 쏙 → 인사할 때 딩동. 해설(3.7초)이 나오기 전에 끝나요. 직접 만든 소리예요 */}
      <Audio src={staticFile('s1b/sfx.wav')} />
      <Main />
    </>
  );
}
