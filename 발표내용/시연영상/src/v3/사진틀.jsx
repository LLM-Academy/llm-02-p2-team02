// 앱 화면 사진(public/app/)으로 만든 3~6장면(P3~P6)이 함께 쓰는 틀이에요.
// 사진은 내 컴퓨터 예시 모드에서 찍었어요 (가상 데이터). 위치 숫자는 앱에서 잰 값이에요 (휴대폰 430×900, 컴퓨터 1440×900)
import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame, interpolate, Easing } from 'remotion';
import { C, ease } from './공통.jsx';
import { Auri, Words } from './S1b.jsx';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const lerp = (a, b, p) => a + (b - a) * p;
const IN = 7; // 흐림과 박스가 함께 나오고 사라지는 프레임 수
/** 음성 안의 초(1배 기준)를 장면 프레임으로. 예: at(lines[0], 1.6) */
export const at = (line, sec) => Math.round(line.from + sec * 20);
export const PURPLE = '#5A31AE';
export const NOTE = '예시 모드로 찍은 실제 앱 화면이에요 (가상 데이터)';

/** 지금 강조하는 곳 하나. 흐림·박스·선명한 부분이 모두 같은 값(p)을 써서 함께 나오고 함께 사라져요 */
const focusAt = (f, list) => {
  const n = list.findIndex((x) => f >= x.from && f < x.to);
  if (n < 0) return null;
  const c = list[n], b = list[n - 1], d = list[n + 1];
  const glide = b && b.to === c.from, stay = c.hold || (d && d.from === c.to); // 이어지는 강조는 사라지지 않고 미끄러져 옮겨 가요
  const p = Math.min(glide ? 1 : ease(f, c.from, c.from + IN), stay ? 1 : 1 - ease(f, c.to - IN, c.to));
  const g = glide ? interpolate(f, [c.from, c.from + 10], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) }) : 1;
  const pad = (x) => { const m = x.pad ?? 5, [a, y, w, h] = x.r; return [a - m, y - m, w + m * 2, h + m * 2, Math.min((x.rad ?? 14) + m, (h + m * 2) / 2)]; };
  const now = pad(c), old = glide ? pad(b) : now;
  return { p, r: now.map((v, k) => lerp(old[k], v, g)), color: c.color, label: g > 0.9 ? c.label : null, push: glide ? 0 : 1 - ease(f, c.from, c.from + IN) };
};

/** 앱 화면 창. shots: [{ at, src }] 바뀌는 사진 · cam: [{ at, x, y, w }] 보는 곳 · focus: [{ from, to, r: [x,y,w,h], rad }] 강조 · hold: 화면이 바뀌는 순간까지 남아 있다가 함께 사라져요 · dims: [[from, to]] 통째로 흐리게 · taps: 누르는 곳 */
export const Screen = ({ kind = 'pc', x, y, w, h, shots, cam, focus = [], dims = [], taps = [], color, children }) => {
  const f = useCurrentFrame(), phone = kind === 'phone', main = color ?? (phone ? C.cg : PURPLE);
  let v = cam[0];
  for (let n = 1; n < cam.length; n++) if (f >= cam[n].at) {
    const p = cam[n].cut ? 1 : interpolate(f, [cam[n].at, cam[n].at + 14], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
    v = { x: lerp(v.x, cam[n].x, p), y: lerp(v.y, cam[n].y, p), w: lerp(v.w, cam[n].w, p) };
  }
  const k = w / v.w, iw = phone ? 430 : 1440, F = focusAt(f, focus);
  const dim = dims.reduce((m, [a, b]) => Math.max(m, f >= a && f < b ? Math.min(a <= 0 ? 1 : ease(f, a, a + IN), 1 - ease(f, b - IN, b)) : 0), 0);
  const blur = Math.max(F?.p ?? 0, dim), bar = phone ? 0 : 42, rad = phone ? 46 : 22;
  const hard = (s) => !s || cam.some((c) => c.cut && c.at === s.at); // 보는 곳이 함께 바뀌면 겹치지 않고 바로 바꿔요
  const pics = (sharp) => shots.map((s, n) => f >= s.at && f < (shots[n + 1]?.at ?? 1e6) + (sharp || hard(shots[n + 1]) ? 0 : 5) && (
    <Img key={n} src={staticFile(`app/${s.src}.jpg`)} style={{ position: 'absolute', left: 0, top: 0, width: iw * k, height: 900 * k, maxWidth: 'none', opacity: n && !sharp && !hard(s) ? ease(f, s.at, s.at + 5) : 1 }} />));
  const layer = { position: 'absolute', left: -v.x * k, top: -v.y * k, width: iw * k, height: 900 * k };
  const R = F && F.r.map((q) => q * k);
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h + bar, boxSizing: 'content-box', borderRadius: rad, background: '#fff', boxShadow: '0 30px 70px rgba(70,40,130,.24)', ...(phone ? { border: '12px solid #1B1626', margin: -12, borderRadius: rad + 12 } : { outline: '2px solid rgba(90,49,174,.16)' }) }}>
      {!phone && <div style={{ height: bar, display: 'flex', alignItems: 'center', gap: 11, paddingLeft: 22, borderBottom: '2px solid #EEE8F8', boxSizing: 'border-box' }}>{['#FF5F57', '#FEBC2E', '#28C840'].map((c) => <span key={c} style={{ width: 15, height: 15, borderRadius: 99, background: c }} />)}</div>}
      <div style={{ position: 'absolute', left: 0, right: 0, top: bar, height: h, overflow: 'hidden', borderRadius: phone ? rad : `0 0 ${rad}px ${rad}px` }}>
        <div style={{ ...layer, filter: blur > 0.01 ? `blur(${blur * 8}px)` : 'none' }}>{pics()}{children?.(k)}</div>
        <AbsoluteFill style={{ background: '#F3EDFF', opacity: blur * 0.5 }} />
        {F && <div style={{ ...layer, opacity: F.p, clipPath: `inset(${R[1]}px ${iw * k - R[0] - R[2]}px ${900 * k - R[1] - R[3]}px ${R[0]}px round ${R[4]}px)` }}>{pics(true)}{children?.(k)}</div>}
        {F && <div style={{ ...layer, opacity: F.p }}>
          <div style={{ position: 'absolute', left: R[0], top: R[1], width: R[2], height: R[3], boxSizing: 'border-box', border: `6px solid ${F.color ?? main}`, borderRadius: R[4], boxShadow: `0 0 0 ${8 + F.push * 16}px ${F.color ?? main}2E, 0 18px 44px rgba(60,30,120,.22)` }}>
            {F.label && <div style={{ position: 'absolute', right: -6, top: -6, background: F.color ?? main, color: '#fff', fontSize: 36, fontWeight: 900, padding: '8px 28px', borderRadius: `0 ${R[4]}px 0 18px` }}>{F.label}</div>}
          </div>
        </div>}
        <div style={layer}>{taps.map((t, n) => <Tap key={n} {...t} k={k} />)}</div>
      </div>
    </div>
  );
};

/** 누르는 표시. at에 눌러요 */
const Tap = ({ at: a, x, y, k }) => {
  const f = useCurrentFrame();
  if (f < a - 9 || f > a + 12) return null;
  const p = ease(f, a - 9, a - 1), q = ease(f, a, a + 12);
  return <>
    <div style={{ position: 'absolute', left: x * k - 32, top: y * k - 32, width: 64, height: 64, borderRadius: 99, background: 'rgba(255,255,255,.9)', border: '6px solid #231B2E', boxSizing: 'border-box', opacity: p * (1 - q), transform: `scale(${1.5 - 0.6 * p})` }} />
    <div style={{ position: 'absolute', left: x * k - 75, top: y * k - 75, width: 150, height: 150, borderRadius: 99, border: '6px solid #231B2E', boxSizing: 'border-box', opacity: f >= a ? 1 - q : 0, transform: `scale(${0.4 + q})` }} />
  </>;
};

/** 서비스 소개와 같은 흰색·연보라 배경 */
export const Mood = ({ red = 0 }) => <>
  <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 46%, #fff 40%, #EBE1FC 100%)' }} />
  {red > 0 && <AbsoluteFill style={{ opacity: red, background: 'radial-gradient(circle at 50% 46%, #fff 34%, #FFE0E6 100%)' }} />}
</>;

/** 왼쪽 글: 작은 아우리 + 이름표 + 큰 제목(낱말씩) + 설명 한 줄. items: [{ from, to, tag, tagColor, title: [[낱말, 색], …] 줄마다 배열, desc }] */
export const Side = ({ items, x = 120 }) => {
  const f = useCurrentFrame(), n = items.findIndex((s) => f >= s.from && f < (s.to ?? 1e6)), s = items[n];
  if (!s) return null;
  const hop = f - s.from < 12 ? Math.sin(((f - s.from) / 12) * Math.PI) * 0.12 : 0;
  return <>
    <Auri cx={x + 62} cy={250} size={150} t={f / 20} look={0.6} blink={f % 75 < 5 ? 1 : 0} sx={1 + hop} sy={1 - hop} shadow={0.6} />
    <div key={n} style={{ position: 'absolute', left: x, top: 356 }}>
      <div style={{ display: 'inline-block', background: s.tagColor ?? C.cg, color: '#fff', fontSize: 32, fontWeight: 800, letterSpacing: -1, padding: '8px 26px', borderRadius: 99 }}>{s.tag}</div>
      <div style={{ marginTop: 26 }}>{s.title.map((row, r) => <Words key={r} at={s.from + r * 5} words={row} gap={3} style={{ fontSize: 74, fontWeight: 900, letterSpacing: -4, lineHeight: 1.26 }} />)}</div>
      <div style={{ marginTop: 22, fontSize: 36, fontWeight: 600, letterSpacing: -1, color: C.sub, opacity: ease(f, s.from + 10, s.from + 20) }}>{s.desc}</div>
    </div>
  </>;
};

/** 휴대폰에서 컴퓨터로 날아가는 기록 (from에 떠나 to에 도착) */
export const Fly = ({ from, to, x1, x2, y, color = PURPLE }) => {
  const f = useCurrentFrame();
  if (f < from || f > to + 8) return null;
  const p = interpolate(f, [from, to], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) }), q = ease(f, to, to + 8);
  return <>{[0, 1, 2, 3].map((n) => {
    const b = Math.max(0, p - n * 0.09), s = (46 - n * 9) * (1 - q);
    return <div key={n} style={{ position: 'absolute', left: lerp(x1, x2, b) - s / 2, top: y - Math.sin(b * Math.PI) * 70 - s / 2, width: s, height: s, borderRadius: 99, background: color, opacity: 1 - n * 0.22 }} />;
  })}</>;
};
/** 두 화면 위 이름표 */
export const Name = ({ x, children, color }) => <div style={{ position: 'absolute', left: x, top: 34, background: color, color: '#fff', fontSize: 34, fontWeight: 800, letterSpacing: -1, padding: '9px 30px', borderRadius: 99 }}>{children}</div>;
