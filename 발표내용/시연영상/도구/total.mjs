import { createRequire } from 'module'; import path from 'path';
const proj=process.argv[2]; const q=createRequire(path.join(proj,'package.json'));
const serveUrl=await q('@remotion/bundler').bundle({entryPoint:path.join(proj,'src/index.jsx'),publicDir:path.join(proj,'public')});
const c=await q('@remotion/renderer').getCompositions(serveUrl);
console.log(c.filter(x=>x.id.startsWith('V3')).map(x=>`${x.id} ${(x.durationInFrames/30).toFixed(1)}초`).join(' | ')); process.exit(0);
