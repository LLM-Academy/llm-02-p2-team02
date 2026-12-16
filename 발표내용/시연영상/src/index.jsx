import React from 'react';
import { registerRoot, Composition } from 'remotion';
import { Demo } from './Demo.jsx';
import tl from './timeline.json';
import { V2 } from './v2/V2.jsx';
import tl2 from './v2/timeline.json';

const Root = () => (
  <>
    <Composition id="Demo" component={Demo} durationInFrames={tl.total} fps={tl.fps} width={1920} height={1080} />
    <Composition id="V2" component={V2} durationInFrames={tl2.total} fps={tl2.fps} width={1920} height={1080} />
  </>
);
registerRoot(Root);
