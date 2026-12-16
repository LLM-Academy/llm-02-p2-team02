// 장면 8개를 잇고 해설 음성과 자막을 넣어요. 해나만 고쳐요.
import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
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

// 장면마다 timing = { lead: 첫 문장 앞 초, gaps: [문장 뒤 쉬는 초…], tail: 마지막 문장 뒤 초, caption: 자막 보이기 }
export const SCENES = Object.entries({ s1: S1, s2: S2, s3: S3, s4: S4, s5: S5, s6: S6, s7: S7, s8: S8 }).map(([id, m]) => {
  const { lead = 0.4, gaps = [], tail = 0.6, caption = true } = m.timing ?? {};
  let at = lead;
  const lines = 해설[id].map((l, i, all) => {
    const from = Math.round(at * FPS), to = Math.round((at + l.dur) * FPS);
    at += l.dur + (i < all.length - 1 ? gaps[i] ?? 0.3 : tail);
    return { ...l, from, to };
  });
  return { id, Comp: m.default, lines, caption, frames: Math.round(at * FPS) };
});
export const TOTAL = SCENES.reduce((n, s) => n + s.frames, 0);

export const Scene = ({ id }) => {
  const { Comp, lines, caption, frames } = SCENES.find((s) => s.id === id);
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily: FONT, color: C.ink, wordBreak: 'keep-all' }}>
      <Comp lines={lines} frames={frames} />
      {lines.map((l, i) => <Sequence key={i} from={l.from} durationInFrames={(lines[i + 1]?.from ?? frames) - l.from} layout="none">
        <Audio src={staticFile(l.audio)} />
        {caption && <Caption>{l.text}</Caption>}
      </Sequence>)}
    </AbsoluteFill>
  );
};

export const V3 = () => {
  let at = 0;
  return <>{SCENES.map((s) => { const from = at; at += s.frames; return <Sequence key={s.id} from={from} durationInFrames={s.frames}><Scene id={s.id} /></Sequence>; })}</>;
};
