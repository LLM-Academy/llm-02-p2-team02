import React from 'react';
import { registerRoot, Composition } from 'remotion';
import { Demo } from './Demo.jsx';
import tl from './timeline.json';
import { V2 } from './v2/V2.jsx';
import tl2 from './v2/timeline.json';
import { V3, Scene, SCENES, TOTAL } from './v3/V3.jsx';

const size = { fps: 30, width: 1920, height: 1080 };
const Root = () => (
  <>
    {/* 새 영상: 전체는 V3, 한 장면만은 V3-s1 ~ V3-s8 */}
    <Composition id="V3" component={V3} durationInFrames={TOTAL} {...size} />
    {SCENES.map((s) => <Composition key={s.id} id={`V3-${s.id}`} component={Scene} defaultProps={{ id: s.id }} durationInFrames={s.frames} {...size} />)}
    {/* 예전 영상 (비상용, 고치지 않아요) */}
    <Composition id="Demo" component={Demo} durationInFrames={tl.total} fps={tl.fps} width={1920} height={1080} />
    <Composition id="V2" component={V2} durationInFrames={tl2.total} fps={tl2.fps} width={1920} height={1080} />
  </>
);
registerRoot(Root);
