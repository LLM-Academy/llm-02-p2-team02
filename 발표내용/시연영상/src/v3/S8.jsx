// 8장면 · 마무리 · 만드는 사람: 해나 (다른 사람은 고치지 않아요)
// 큰 글자가 곧 해설이라 자막은 넣지 않아요 (caption: false).
import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { C, ease, useLine } from './공통.jsx';

// 끝은 작은 글씨를 읽을 시간이에요
export const timing = { lead: 0.4, tail: 4.5, caption: false };

// 클로바 워터마크는 V3.jsx가 모든 장면에 넣어요. 여기는 목소리 이름을 글로 한 번 더 적어요
const VOICE = '음성: 네이버 클로바더빙(봄달)';

const Pic = ({ src, cx, h, p }) => <Img src={staticFile(`${src}.png`)} style={{ position: 'absolute', left: cx, top: 900 - h, height: h, opacity: p, transform: `translateX(-50%) translateY(${(1 - p) * 30}px)` }} />;
const up = (p) => ({ opacity: p, transform: `translateY(${(1 - p) * 24}px)` });

export default function S8({ lines }) {
  const { f, t } = useLine(lines);
  const l = lines[0], d = l.to - l.from;
  const a = ease(t, 0, 8), b = ease(t, d * 0.45, d * 0.45 + 8), c = ease(f, l.to - 6, l.to + 4), e = ease(f, l.to + 4, l.to + 14);
  return (
    <>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 62%, #fff 46%, #FFE9D6 100%)' }} />
      <div style={{ position: 'absolute', top: 70, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 44, fontSize: 138, fontWeight: 900, letterSpacing: -7, lineHeight: 1.2, whiteSpace: 'nowrap' }}>
        <div style={up(a)}>기록은 <span style={{ color: C.cg }}>가볍게</span>,</div>
        <div style={up(b)}>돌봄은 <span style={{ color: C.sw }}>깊게</span>.</div>
      </div>
      <div style={{ position: 'absolute', top: 272, left: 0, right: 0, textAlign: 'center', fontSize: 46, fontWeight: 800, color: C.sub, ...up(c) }}>판단과 결정은 언제나 사람이 해요</div>
      <Pic src="char/manager_3" cx={650} h={540} p={ease(f, 0, 10)} />
      <Pic src="s1/visit1" cx={1120} h={520} p={ease(f, 4, 14)} />
      <div style={{ position: 'absolute', top: 946, left: 0, right: 0, textAlign: 'center', fontSize: 30, fontWeight: 700, lineHeight: 1.55, color: C.sub, opacity: e }}>
        시연에 나온 어르신과 기록은 모두 가상 데이터예요<br />{VOICE}
      </div>
    </>
  );
}
