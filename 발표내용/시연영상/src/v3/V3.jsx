// 장면 8개를 잇고 해설 음성과 자막을 넣어요. 해나만 고쳐요.
import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, staticFile } from 'remotion';
import 해설 from './해설.json';
import { C, Caption, FONT, FPS } from './공통.jsx';
import * as S1 from './S1.jsx';
import * as S2 from './S2.jsx';
import * as S3 from './S3.jsx';
import * as S4 from './S4.jsx';
import * as S5 from './S5.jsx';
import * as S6 from './S6.jsx';
import * as S7 from './S7.jsx';
import * as S8 from './S8.jsx';

// 8장면 모두 같은 빠르기예요. 목소리와 장면 길이가 함께 빨라져요 (해나 결정, 2026-12-17)
export const SPEED = 1.5;

// 장면마다 timing = { lead: 첫 문장 앞 초, gaps: [문장 뒤 쉬는 초…], tail: 마지막 문장 뒤 초, caption: 자막 보이기 } (초는 1배 기준으로 적어요)
export const SCENES = Object.entries({ s1: S1, s2: S2, s3: S3, s4: S4, s5: S5, s6: S6, s7: S7, s8: S8 }).map(([id, m]) => {
  const { lead = 0.4, gaps = [], tail = 0.6, caption = true } = m.timing ?? {};
  let at = lead;
  const lines = 해설[id].map((l, i, all) => {
    const from = Math.round((at / SPEED) * FPS), to = Math.round(((at + l.dur) / SPEED) * FPS);
    at += l.dur + (i < all.length - 1 ? gaps[i] ?? 0.3 : tail);
    return { ...l, from, to };
  });
  return { id, Comp: m.default, lines, caption, frames: Math.round((at / SPEED) * FPS) };
});
export const TOTAL = SCENES.reduce((n, s) => n + s.frames, 0);

export const Scene = ({ id }) => {
  const { Comp, lines, caption, frames } = SCENES.find((s) => s.id === id);
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily: FONT, color: C.ink, wordBreak: 'keep-all' }}>
      <Comp lines={lines} frames={frames} />
      {/* 클로바더빙 공식 워터마크. 모든 장면 오른쪽 위에 작게 넣어요. difference라서 밝은 곳은 어둡게, 밤 장면은 밝게 보여요 */}
      <Img src={staticFile('clova_watermark.png')} style={{ position: 'absolute', right: 24, top: 18, width: 130, mixBlendMode: 'difference' }} />
      {lines.map((l, i) => <Sequence key={i} from={l.from} durationInFrames={(lines[i + 1]?.from ?? frames) - l.from} layout="none">
        <Audio src={staticFile(l.audio)} playbackRate={SPEED} />
        {caption && <Caption>{l.text}</Caption>}
      </Sequence>)}
    </AbsoluteFill>
  );
};

export const V3 = () => {
  let at = 0;
  return <>{SCENES.map((s) => { const from = at; at += s.frames; return <Sequence key={s.id} from={from} durationInFrames={s.frames}><Scene id={s.id} /></Sequence>; })}</>;
};
