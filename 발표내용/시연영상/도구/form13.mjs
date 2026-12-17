// 제13호 초안을 스크롤하며 적는 모습을 한 장씩 찍어요 (내 컴퓨터 예시 모드)
import { createRequire } from 'module'; import fs from 'fs';
const [proj, out, probe] = process.argv.slice(2); const { chromium } = createRequire(proj + '/package.json')('playwright'); const B = 'http://localhost:3210';
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const line = fs.readFileSync(`${proj}/rec_s5.mjs`, 'utf8').split(/\r?\n/).find((l) => l.startsWith('const MEMO')); let MEMO = new Function(line + '; return MEMO;')(); if (Array.isArray(MEMO)) MEMO = MEMO.join(' ');
const br = await chromium.launch({ channel: 'chrome' }); const ctx = await br.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, locale: 'ko-KR' });
await ctx.clock.install({ time: new Date('2026-12-17T14:17:50+09:00') }); const sw = await ctx.newPage(), cg = await ctx.newPage(); await cg.setViewportSize({ width: 430, height: 900 }); for (const p of [sw, cg]) p.setDefaultTimeout(20000);
const open = async (p, path) => { await p.goto(B + path, { waitUntil: 'networkidle', timeout: 90000 }); await p.addStyleTag({ content: 'nextjs-portal{display:none!important} ::-webkit-scrollbar{display:none} *{caret-color:transparent}' }); const s = p.getByRole('button', { name: '건너뛰기' }); if (await s.count() && await s.first().isVisible()) await s.first().click(); await p.waitForTimeout(800); };
await open(sw, '/social-worker'); await open(cg, '/caregiver');
await cg.getByRole('button', { name: /방문 기록 시작하기/ }).click(); await cg.locator('button.row', { hasText: '권순옥' }).click(); await cg.getByRole('radio', { name: /방문/ }).click(); await cg.locator('button.met.yes').click(); await cg.waitForTimeout(600);
await cg.locator('#memo').fill(MEMO); await cg.getByRole('button', { name: '메모 완료' }).click(); await cg.getByText('AI가 메모를 정리하고 있어요').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {}); await cg.waitForTimeout(1200);
const yes = cg.getByRole('button', { name: /네, 긴급이에요/ }); if (await yes.count() && await yes.first().isVisible()) await yes.first().click();
const answerAll = async (cg) => { // 남은 질문을 넘겨서 저장 전 화면까지
  for (let i = 0; i < 8; i++) {
    if (await saveBtn(cg).count()) return;
    for (const n of ['모르겠어요', '건너뛰기']) { const b = cg.getByRole('button', { name: n, exact: true }); if (await b.count() && await b.first().isVisible()) await b.first().click().catch(() => {}); }
    const done = cg.getByRole('button', { name: /다 골랐어요/ }); if (await done.count() && await done.first().isEnabled()) await done.first().click().catch(() => {});
    await cg.waitForTimeout(700);
  }
};
const saveBtn = (cg) => cg.getByRole('button', { name: /저장하고 업무일지 보기/ });
await answerAll(cg); await saveBtn(cg).click(); await cg.getByText(/기록을 저장했어요/).waitFor({ timeout: 60000 }).catch(() => {});
const go = sw.getByRole('button', { name: '지금 확인하기' }); await sw.bringToFront(); await go.waitFor({ timeout: 30000 }); await go.click(); await sw.waitForTimeout(1200);
await sw.getByRole('button', { name: '입원·사고 처리함' }).first().click(); await sw.getByRole('button', { name: '다 확인했어요' }).waitFor(); await sw.setViewportSize({ width: 1440, height: 696 }); await sw.waitForTimeout(900);
const box = await sw.locator('.modal').boundingBox(); console.log('창', box);
const info = await sw.evaluate(() => { const m = document.querySelector('.modal'); const sc = [m, ...m.querySelectorAll('*')].filter((e) => e.tagName !== 'TEXTAREA' && e.scrollHeight > e.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(e).overflowY))[0]; window.SC = sc; const y = (q) => { const e = document.querySelector(q); return e ? Math.round(e.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop) : null; }; return { cls: sc.className, h: sc.clientHeight, sh: sc.scrollHeight, top: Math.round(sc.getBoundingClientRect().top), warn: (({ x, y, width, height }) => [x, y, width, height])(document.querySelector('.m-warn').getBoundingClientRect()), name: y('#r-name'), at: y('#r-at'), found: y('#r-found'), detail: y('#r-detail'), action: y('#r-action'), phone: y('.phone-q') }; }); console.log(JSON.stringify(info));
if (probe) { await sw.screenshot({ path: out + '/p0.png' }); await sw.evaluate((v) => { SC.scrollTop = v; }, info.phone - 20); await sw.screenshot({ path: out + '/p1.png' }); await br.close(); process.exit(); }

// 한 장씩: 0~117 맨 위 → 118~195 내려가기 → 적기 → 282~305 맨 아래 → 359
const io = (a, b, v) => { const x = Math.min(1, Math.max(0, (v - a) / (b - a))); return x * x * (3 - 2 * x); };
const MAX = info.sh; const T = 360; const AT = '2026-12-15 14:00', FO = '2026-12-15 14:10', FI = '생활지원사'; let last = '', lastFile = '';
const cut = (t, v, a, per) => t.slice(0, Math.max(0, Math.min(t.length, Math.floor((v - a) / per) + 1)));
for (let v = 0; v < T; v++) {
  if (v === 200) await sw.locator('input[name="r-place"]').first().check();
  const a = v >= 206 ? cut(AT, v, 206, 1.5) : '', b = v >= 240 ? cut(FO, v, 240, 1.5) : '', c = v >= 268 ? cut(FI, v, 268, 2.2) : '';
  const key = [a, b, c, v >= 200].join('|');
  const changed = key !== last;
  if (changed) { if (a && !b && !c) await sw.locator('#r-at').fill(a); if (b && !c) await sw.locator('#r-found').fill(b); if (c) await sw.locator('#r-finder').fill(c); last = key; }
  const bottom = await sw.evaluate(() => SC.scrollHeight - SC.clientHeight);
  const top = 653 * io(118, 196, v) + 90 * io(230, 240, v) + (bottom - 743) * io(284, 310, v);
  const moving = (v >= 117 && v <= 197) || (v >= 229 && v <= 241) || (v >= 283 && v <= 311);
  const file = `${out}/${String(v).padStart(4, '0')}.jpg`;
  if (v === 0 || changed || moving) { await sw.evaluate((y) => { SC.scrollTop = y; }, top); await sw.screenshot({ path: file, type: 'jpeg', quality: 96, clip: { x: box.x, y: 0, width: box.width, height: 696 } }); lastFile = file; } else fs.copyFileSync(lastFile, file);
}
await br.close(); console.log('끝');
