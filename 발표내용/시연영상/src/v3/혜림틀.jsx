// 혜림이 준 3~6장면 영상(public/hr/)을 해나 영상과 같은 무드로 보여 주는 틀이에요. 해나만 고쳐요.
// 영상을 확대하지 않고 원래 크기(1920×1080)로 써서 선명해요. 중요한 곳만 선명하고 나머지는 살짝 흐려요.
// 강조 시각은 모두 "혜림 영상의 프레임"으로 적어요. 빠르기를 바꿔도 화면 속 기능과 늘 같은 때에 나오고 사라져요.
import React from 'react';
import { AbsoluteFill, Freeze, OffthreadVideo, Sequence, staticFile, useCurrentFrame, interpolate, Easing } from 'remotion';
import { C, ease } from './공통.jsx';
import { PURPLE } from './사진틀.jsx';

const RATE = 1.05; // 해설 빠르기 (해나 장면과 같아요: 1.5 × 0.7)
/** 해설 문장을 놓아요. starts = 문장마다 시작 프레임 */
export const speak = (all, starts) => all.map((l, i) => ({ ...l, from: starts[i], to: starts[i] + Math.round((l.dur / RATE) * 30) }));

/** 시간표. [[혜림 시작, 혜림 끝, 화면에서 쓸 프레임 수]] · 시작과 끝이 같으면 멈춘 화면 */
export const plan = (rows) => {
  let at = 0;
  const segs = rows.map(([s, e, n, z]) => { const g = { s, e, n: n ?? e - s, at, z }; // z: [배율, x, y] 다른 부분과 화면 크기 맞추기
    at += g.n; return g; });
  const src = (f) => { const g = segs.find((x) => f < x.at + x.n) ?? segs[segs.length - 1]; return g.s + ((f - g.at) * (g.e - g.s)) / g.n; };
  const out = (s) => { const g = segs.find((x) => s < x.e || (x.s === x.e && s <= x.s)); return g ? Math.ceil(g.at + (g.e === g.s ? 0 : (Math.max(0, s - g.s) * g.n) / (g.e - g.s)) - 1e-6) : 1e6; };
  return { segs, src, out, frames: at };
};

const IN = 6;
const rr = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`; };
const glideTo = (f, a) => interpolate(f, [a, a + 10], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
export const DEV = {
  phone: { x: 105, y: 94, w: 393, h: 800, r: 48 }, pc: { x: 550, y: 94, w: 1268, h: 800, r: 20 },
  phone3: { x: 320, y: 30, w: 421, h: 860, r: 50 }, pc6: { x: 291, y: 36, w: 1338, h: 844, r: 22 },
};

const Film = ({ src, P, style: full }) => P.segs.map((g, k) => { const style = g.z ? { ...full, transformOrigin: '0 0', transform: `translate(${g.z[1]}px, ${g.z[2]}px) scale(${g.z[0]})` } : full; return <Sequence key={k} from={g.at} durationInFrames={g.n} layout="none">
  {g.s === g.e ? <Freeze frame={0}><OffthreadVideo src={staticFile(src)} trimBefore={g.s} muted pauseWhenBuffering style={style} /></Freeze>
    : <OffthreadVideo src={staticFile(src)} trimBefore={g.s} playbackRate={(g.e - g.s) / g.n} muted pauseWhenBuffering style={style} />}
</Sequence>; });

/** focus: [{ from, to (혜림 프레임), r: [[x,y,w,h]…], at: [시작, 끝] (화면 프레임으로 바로 적을 때), box: 선 보이기, color, rad, glide: 앞 강조에서 미끄러져 오기, blur }] */
export const Rec = ({ src, plan: P, devs, focus = [], dx = 0, children }) => {
  const f = useCurrentFrame(), D = devs.map((d) => DEV[d]);
  const F = focus.map((x) => ({ ...x, a: x.at ? x.at[0] : P.out(x.from), b: x.at ? x.at[1] : P.out(x.to) }));
  const n = F.findIndex((x) => f >= x.a && f < x.b), c = F[n], before = F[n - 1], next = F[n + 1];
  let p = 0, R = [];
  if (c) {
    const on = before && before.b === c.a, stay = c.hold || (next && next.a === c.b); // hold: 화면이 바뀌는 순간까지 남아 있다가 함께 사라져요
    p = Math.min(on || c.a === 0 ? 1 : ease(f, c.a, c.a + IN), stay || c.b >= P.frames ? 1 : 1 - ease(f, c.b - IN, c.b));
    const g = on && c.glide ? glideTo(f, c.a) : 1;
    R = (typeof c.r === 'function' ? c.r(P.src(f)) : c.r).map((q, k) => q.map((v, m) => (g < 1 && before.r[k] ? before.r[k][m] + (v - before.r[k][m]) * g : v)));
  }
  const rad = c?.rad ?? 16, full = { position: 'absolute', left: 0, top: 0, width: 1920, height: 1080 };
  return (
    <div style={{ ...full, transform: dx ? `translateX(${dx}px)` : 'none' }}>
      {D.map((d, k) => <div key={k} style={{ position: 'absolute', left: d.x + 2, top: d.y + 2, width: d.w - 4, height: d.h - 4, borderRadius: d.r, background: '#1B1626', boxShadow: '0 30px 70px rgba(70,40,130,.24)' }} />)}
      {/* 아래: 흐려지는 영상 · 위: 강조하는 곳만 보이는 선명한 영상. 두 영상은 같은 프레임이에요 */}
      <div style={{ ...full, clipPath: `path('${D.map((d) => rr(d.x, d.y, d.w, d.h, d.r)).join('')}')` }}>
        <div style={{ ...full, filter: p > 0.01 ? `blur(${p * (c.blur ?? 5)}px)` : 'none' }}><Film src={src} P={P} style={full} /></div>
        <AbsoluteFill style={{ background: '#F3EDFF', opacity: p * 0.36 }} />
        {D.map((d, k) => <div key={k} style={{ position: 'absolute', left: d.x, top: d.y, width: d.w, height: d.h, boxSizing: 'border-box', border: '10px solid #1B1626', borderRadius: d.r - 2 }} />)}
      </div>
      <div style={{ ...full, opacity: p, clipPath: p > 0.01 && R.length ? `path('${R.map((q) => rr(...q, rad)).join('')}')` : 'inset(50%)' }}><Film src={src} P={P} style={full} /></div>
      {p > 0.01 && c.box !== false && R.slice(0, c.boxes ?? 9).map((q, k) => <div key={k} style={{ position: 'absolute', left: q[0], top: q[1], width: q[2], height: q[3], boxSizing: 'border-box', border: `6px solid ${c.color ?? PURPLE}`, borderRadius: rad, opacity: p, boxShadow: `0 0 0 7px ${c.color ?? PURPLE}2B, 0 14px 36px rgba(60,30,120,.2)` }} />)}
      {children}
    </div>
  );
};

/** 휴대폰에서 컴퓨터로 가는 화살표 (혜림 영상의 화살표와 같은 자리, 같은 때) */
export const Arrow = ({ P, from, to, color }) => {
  const f = useCurrentFrame(), a = P.out(from), b = P.out(to);
  if (f < a || f >= b) return null;
  const p = ease(f, a, a + 6) * (1 - ease(f, b - 6, b));
  return <div style={{ position: 'absolute', left: 524 - 58, top: 492 - 58, width: 116, height: 116, borderRadius: 99, background: color, opacity: p, display: 'grid', placeItems: 'center', boxShadow: '0 14px 34px rgba(40,20,90,.3)', transform: `translateX(${(1 - ease(f, a, a + 8)) * -22}px)` }}>
    <svg width="64" height="64" viewBox="0 0 64 64"><path d="M8 32H54M36 13L55 32L36 51" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" /></svg>
  </div>;
};

/** 기록이 휴대폰에서 컴퓨터로 날아가요. p1 → p2, 시각은 화면 프레임 */
export const Carry = ({ from, to, p1, p2, color, children }) => {
  const f = useCurrentFrame();
  if (f < from || f > to + 8) return null;
  const at = (d) => { const p = interpolate(f - d, [from + 6, to], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) }); return [p1[0] + (p2[0] - p1[0]) * p, p1[1] + (p2[1] - p1[1]) * p - Math.sin(p * Math.PI) * 130, p]; };
  const o = ease(f, from, from + 6) * (1 - ease(f, to, to + 8));
  return <>{[9, 6, 3].map((d, k) => { const [x, y, p] = at(d); return p > 0.02 && p < 0.98 && <div key={d} style={{ position: 'absolute', left: x - 13, top: y - 13, width: 26, height: 26, borderRadius: 99, background: color, opacity: o * (0.25 + k * 0.18) }} />; })}
    <div style={{ position: 'absolute', left: at(0)[0], top: at(0)[1], transform: `translate(-50%, -50%) scale(${0.8 + 0.2 * ease(f, from, from + 6)})`, opacity: o, background: color, color: '#fff', border: '5px solid #fff', fontSize: 38, fontWeight: 900, letterSpacing: -1.5, padding: '14px 34px', borderRadius: 99, whiteSpace: 'nowrap', boxShadow: '0 18px 44px rgba(40,20,70,.34)' }}>{children}</div></>;
};

/** 크게 볼 글을 카드로 띄워요 (앱 화면은 확대하지 않아요). 시각은 화면 프레임 */
export const BigCard = ({ from, to, cx, top, w, small, color, children }) => {
  const f = useCurrentFrame(), p = ease(f, from, from + 9) * (1 - ease(f, to - 6, to));
  return p > 0 && <div style={{ position: 'absolute', left: cx - w / 2, top, width: w, boxSizing: 'border-box', background: '#fff', borderRadius: 34, borderLeft: `16px solid ${color}`, padding: '34px 44px 38px', boxShadow: '0 30px 80px rgba(60,30,120,.28)', opacity: p, transform: `translateY(${(1 - p) * 26}px)`, whiteSpace: 'nowrap' }}>
    <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: -1, color }}>{small}</div>
    <div style={{ fontSize: 56, fontWeight: 900, letterSpacing: -2.8, lineHeight: 1.42, marginTop: 8 }}>{children}</div>
  </div>;
};

/** 화면 위 이름표 (가운데 맞춤) */
export const Tag = ({ cx, color, children }) => <div style={{ position: 'absolute', left: cx, top: 20, transform: 'translateX(-50%)', background: color, color: '#fff', fontSize: 32, fontWeight: 800, letterSpacing: -1, padding: '8px 30px', borderRadius: 99, whiteSpace: 'nowrap' }}>{children}</div>;
export const REC_NOTE = '실제 앱 화면을 녹화했어요 (가상 데이터)';
