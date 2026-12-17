import { createRequire } from 'module'; import path from 'path'; import fs from 'fs';
const [proj, out, spec, scale='0.34'] = process.argv.slice(2); const S = JSON.parse(spec);
const require = createRequire(path.join(proj, 'package.json'));
const { bundle } = require('@remotion/bundler'); const { selectComposition, renderStill, openBrowser } = require('@remotion/renderer');
const serveUrl = await bundle({ entryPoint: path.join(proj, 'src/index.jsx'), publicDir: path.join(proj, 'public') });
await Promise.all(Object.entries(S).map(async ([id, frames]) => {
  const browser = await openBrowser('chrome'); const composition = await selectComposition({ serveUrl, id: `V3-${id}`, puppeteerInstance: browser });
  fs.mkdirSync(path.join(out, id), { recursive: true });
  for (const f of frames) { const frame = Math.min(f, composition.durationInFrames - 1); await renderStill({ serveUrl, composition, frame, scale: +scale, imageFormat: 'jpeg', puppeteerInstance: browser, output: path.join(out, id, `${String(frame).padStart(5, '0')}.jpg`) }); }
  console.log(id, composition.durationInFrames); await browser.close({ silent: true });
}));
