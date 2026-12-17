// 8장면 · 마무리 · 만드는 사람: 해나 (다른 사람은 고치지 않아요)
// 큰 글자가 곧 해설이라 자막은 넣지 않아요 (caption: false).
import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { C, ease, useLine } from './공통.jsx';

// 끝은 작은 글씨를 읽을 시간이에요
export const timing = { lead: 0.4, tail: 4.5, caption: false };

// 클로바 워터마크는 V3.jsx가 모든 장면에 넣어요. 여기는 목소리 이름을 글로 한 번 더 적어요
const VOICE = '음성: 네이버 클로바더빙 (해설 봄달 · 아우리 종혁 · 생활지원사 미경)';

const Pic = ({ src, cx, h, p, dy = 0 }) => <Img src={staticFile(`${src}.png`)} style={{ position: 'absolute', left: cx, top: 900 - h + dy, height: h, opacity: p, mixBlendMode: 'multiply', transform: `translateX(-50%) translateY(${(1 - p) * 30}px)` }} />;
/** 아우리에서 따뜻한 빛이 한 번만 은은하게 번져 나가요. 위아래 글과 겹치지 않게 반지름은 325까지예요 (해나 결정). n = 로고가 나온 뒤 지난 프레임 */
const Glow = ({ n }) => {
  if (n <= 0) return null;
  const g = 1 - Math.pow(1 - Math.min(1, n / 90), 3), disc = (r, bg, o) => ({ position: 'absolute', left: 960 - r, top: 608 - r, width: r * 2, height: r * 2, borderRadius: '50%', background: bg, opacity: o });
  return <AbsoluteFill style={{ overflow: 'hidden' }}>
    <div style={disc(150 + 165 * g, 'radial-gradient(circle closest-side, rgba(255,192,122,.6) 0%, rgba(255,202,142,.5) 55%, rgba(255,214,170,.28) 80%, rgba(255,230,210,0) 100%)', 0.8 * Math.min(1, n / 24))} />
    {[0].map((k) => { const q = n / 110; return q > 0 && q < 1 && <div key={k} style={disc(150 + 175 * (1 - Math.pow(1 - q, 1.8)), 'radial-gradient(circle closest-side, rgba(255,200,140,0) 48%, rgba(255,180,108,.42) 78%, rgba(255,205,150,0) 100%)', 0.9 * Math.min(1, q * 6) * (1 - q))} />; })}
  </AbsoluteFill>;
};
const up = (p) => ({ opacity: p, transform: `translateY(${(1 - p) * 24}px)` });

export default function S8({ lines }) {
  const { f, t } = useLine(lines);
  const l = lines[0], d = l.to - l.from;
  const logo = l.from + Math.round(d * 0.55), w = ease(f, logo, logo + 14); // 로고는 "돌봄은" 뒤에 바로 나와요
  const a = ease(t, 0, 8), b = ease(t, d * 0.45, d * 0.45 + 8), c = ease(f, l.to - 6, l.to + 4), e = ease(f, l.to + 4, l.to + 14);
  return (
    <>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 58%, #fff 44%, #EBE1FC 100%)' }} />
      <Glow n={f - logo - 2} />
      <div style={{ position: 'absolute', top: 56, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 44, fontSize: 132, fontWeight: 900, letterSpacing: -7, lineHeight: 1.2, whiteSpace: 'nowrap' }}>
        <div style={up(a)}>기록은 <span style={{ color: C.cg }}>가볍게</span>,</div>
        <div style={up(b)}>돌봄은 <span style={{ color: C.sw }}>깊게</span>.</div>
      </div>
      <div style={{ position: 'absolute', top: 236, left: 0, right: 0, textAlign: 'center', fontSize: 44, fontWeight: 800, color: C.sub, ...up(c) }}>판단과 결정은 언제나 사람이 해요</div>
      {/* 로고는 화면 한가운데, 양옆 사람과의 간격은 같게 (해나 결정) */}
      <Pic src="char/manager_3" cx={596} h={552} dy={17} p={ease(f, 0, 10)} />
      <Pic src="s1/visit1" cx={1400} h={520} p={ease(f, 4, 14)} />
      <div style={{ position: 'absolute', left: 760, top: 440, width: 400, textAlign: 'center', opacity: w, transform: `scale(${0.86 + 0.14 * w})` }}><Img src={staticFile('char/로고_아우리.png')} style={{ height: 260, borderRadius: 62, boxShadow: '0 0 60px rgba(255,180,105,.5), 0 18px 44px rgba(150,80,60,.18)' }} /><div style={{ fontSize: 96, fontWeight: 900, letterSpacing: -5, lineHeight: 1.2, marginTop: 6 }}>아우리</div></div>
      <div style={{ position: 'absolute', top: 946, left: 0, right: 0, textAlign: 'center', fontSize: 30, fontWeight: 700, lineHeight: 1.55, color: C.sub, opacity: e }}>
        시연에 나온 어르신과 기록은 모두 가상 데이터예요<br />{VOICE}
      </div>
    </>
  );
}
