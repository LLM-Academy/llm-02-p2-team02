// 시연 녹화 프로그램. 사람이 쓰는 속도로 두 화면을 움직이며 녹화하고, 단계별 시각을 적어 둬요.
// 사용:  node record.mjs 일반 local     (내 컴퓨터 연습용 앱, 브라우저 안에만 저장)
//        node record.mjs 긴급 local
//        node record.mjs 일반 live      (실제 사이트. 팀 테스트 DB에 저장돼요. 재훈 님 확인 뒤에만!)
import { chromium } from 'playwright';
import fs from 'node:fs';

const kind = 's3';
const mode = 'local';
const LIVE = mode === 'live';
const BASE = 'http://localhost:3200';
const OUT = '녹화원본/v2_s3';
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });


const VIDEO = { width: 1440, height: 900 };
const CG_VP = { width: 430, height: 900 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (a, b) => a + Math.random() * (b - a);

// 화면 안에 그리는 가짜 마우스 커서와 누름 표시 (녹화에는 진짜 커서가 안 찍혀서 넣어요)
const CURSOR_JS = `(() => {
  if (window.__cur) return; window.__cur = true;
  const add = () => {
    const c = document.createElement('div'); c.id = '__cursor';
    c.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24"><path d="M4 2l15 9.5-6.6 1.3 4 7.6-2.9 1.5-4-7.7L4 19z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    c.style.cssText = 'position:fixed;left:-50px;top:-50px;z-index:2147483647;pointer-events:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35));transition:transform .08s';
    document.documentElement.appendChild(c);
    const st = document.createElement('style');
    st.textContent = '@keyframes __rip{from{transform:translate(-50%,-50%) scale(.3);opacity:.55}to{transform:translate(-50%,-50%) scale(1.5);opacity:0}} nextjs-portal{display:none!important}';
    document.documentElement.appendChild(st);
    addEventListener('mousemove', (e) => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
    addEventListener('mousedown', (e) => {
      c.style.transform = 'scale(.86)';
      const r = document.createElement('div');
      r.style.cssText = 'position:fixed;left:' + e.clientX + 'px;top:' + e.clientY + 'px;width:54px;height:54px;border-radius:50%;background:rgba(109,68,255,.45);z-index:2147483646;pointer-events:none;animation:__rip .5s ease-out forwards';
      document.documentElement.appendChild(r); setTimeout(() => r.remove(), 520);
    }, true);
    addEventListener('mouseup', () => { c.style.transform = ''; }, true);
  };
  if (document.documentElement) add(); else addEventListener('DOMContentLoaded', add);
})();`;

const events = [];
function tracker(page, name, t0) {
  page.__pos = { x: page.viewportSize().width / 2, y: page.viewportSize().height * 0.55 };
  return {
    mark: (label) => { const t = (Date.now() - t0) / 1000; events.push({ page: name, label, t: +t.toFixed(2) }); console.log(`  ${name} ${t.toFixed(1)}s  ${label}`); },
  };
}
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
async function moveTo(page, x, y) {
  const a = page.__pos; const d = Math.hypot(x - a.x, y - a.y);
  const steps = Math.max(14, Math.min(46, Math.round(d / 11)));
  const bend = rnd(-0.12, 0.12) * d; // 살짝 휘게
  for (let i = 1; i <= steps; i++) {
    const t = ease(i / steps); const k = Math.sin(Math.PI * t) * bend;
    await page.mouse.move(a.x + (x - a.x) * t + k * (y - a.y) / (d || 1), a.y + (y - a.y) * t - k * (x - a.x) / (d || 1));
    await sleep(13);
  }
  page.__pos = { x, y };
}
async function show(page, loc) { // 부드럽게 화면 안으로
  const el = await loc.elementHandle({ timeout: 15000 });
  const inView = await el.evaluate((e) => { const r = e.getBoundingClientRect(); return r.top > 90 && r.bottom < innerHeight - 110; });
  if (!inView) { await el.evaluate((e) => e.scrollIntoView({ behavior: 'smooth', block: 'center' })); await sleep(850); }
  return el;
}
async function click(page, loc, { before = 320, after = 550 } = {}) {
  const el = await show(page, loc);
  const b = await el.boundingBox();
  await moveTo(page, b.x + b.width * rnd(0.4, 0.6), b.y + b.height * rnd(0.4, 0.6));
  await sleep(before);
  await page.mouse.down(); await sleep(90); await page.mouse.up();
  await sleep(after);
}
async function look(page, loc, ms = 900) { // 누르지 않고 커서만 가져가 보기
  const el = await show(page, loc); const b = await el.boundingBox();
  await moveTo(page, b.x + Math.min(b.width * 0.5, 260), b.y + b.height * 0.5); await sleep(ms);
}
async function scrollBy(page, dy, ms = 1200) { // 천천히 넘겨 보기
  const n = Math.max(20, Math.round(ms / 16));
  for (let i = 0; i < n; i++) { await page.mouse.wheel(0, dy / n); await sleep(16); }
  await sleep(250);
}
async function speak(page, sentences) { // 말하는 속도로 글자가 채워지게
  for (const s of sentences) {
    for (const w of s.split(' ')) { await page.keyboard.insertText(w + ' '); await sleep(rnd(190, 330)); }
    await sleep(rnd(380, 560));
  }
}

// ───────── 강조(튜토리얼) 위치 기록: 0.066초마다 강조할 칸의 위치를 적어 둬요 ─────────
const spots = []; let SP = null, DONE = false, T0 = Date.now();
const spot = (page, label, get) => { SP = { page, label, get: typeof get === 'function' ? get : () => get.boundingBox({ timeout: 300 }) }; };
const unspot = () => { SP = null; };
const startSpots = (pages) => (async () => {
  while (!DONE) {
    const t = +((Date.now() - T0) / 1000).toFixed(2);
    if (SP) { try { const b = await SP.get(); spots.push({ t, pg: pages[SP.page === pages.cg ? 'cgName' : 'swName'], label: SP.label, box: b ? { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) } : null }); } catch { } }
    else spots.push({ t, box: null });
    await sleep(66);
  }
})();
async function tap(page, loc, label, { before = 700, after = 500 } = {}) { // 누를 곳을 먼저 밝히고 눌러요
  const el = await show(page, loc); spot(page, label, () => el.boundingBox()); await sleep(before); // 누를 바로 그 버튼을 따라가요
  const b = await el.boundingBox(); await moveTo(page, b.x + b.width / 2, b.y + b.height / 2); await sleep(250);
  await page.mouse.down(); await sleep(90); await page.mouse.up(); await sleep(after); unspot();
}
// ───────── v2 3장면: 생활지원사 · 배끝분 어르신 ─────────
const MEMO = ['어르신 아침에 끓여 둔 죽이 반 넘게 남아 있었고요,', '어제 점심은 안 드셨다고 하세요.', '틀니 끼면 잇몸이 아프다고 하십니다.', '이번 주는 경로당에 한 번도 안 가셨대요.', '평소보다 말씀이 적으셨어요.'];
const browser = await chromium.launch({ headless: true, channel: 'msedge' });
const ctx = await browser.newContext({ viewport: CG_VP, deviceScaleFactor: 2, recordVideo: { dir: OUT, size: { width: 860, height: 1800 } } });
await ctx.addInitScript(CURSOR_JS);
T0 = Date.now(); const cg = await ctx.newPage();
const C = tracker(cg, 'cg', T0); startSpots({ cg, cgName: 'cg' });
await cg.goto(BASE + '/caregiver', { waitUntil: 'networkidle' }); await sleep(800);
const s0 = cg.getByRole('button', { name: '건너뛰기' }); if (await s0.count()) { await s0.first().click(); await sleep(600); }
C.mark('홈'); await sleep(800);
await click(cg, cg.getByRole('button', { name: /방문 기록 시작하기/ }));
await click(cg, cg.locator('button.row', { hasText: '배끝분' }));
await click(cg, cg.getByRole('radio', { name: /방문/ }), { after: 400 });
await click(cg, cg.locator('button.met.yes'));
C.mark('메모 칸'); await sleep(300);
const memoBox = cg.locator('label.lab').first().locator('xpath=..');
spot(cg, '방문 뒤 30초, 말로 남겨요', memoBox); await sleep(900);
await click(cg, cg.locator('#memo'), { after: 300 });
C.mark('메모 말하기 시작');
await speak(cg, MEMO);
C.mark('메모 말하기 끝'); await sleep(500);
await tap(cg, cg.getByRole('button', { name: '메모 완료' }), '메모 완료', { after: 200 });
C.mark('메모 완료 누름');
await cg.getByText('AI가 메모를 정리하고 있어요').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
C.mark('AI 정리 끝'); await sleep(900);
C.mark('이유 묻기');
spot(cg, 'AI가 빠진 이유를 물어요', cg.locator('section.ask-item').first()); await sleep(1600);
await tap(cg, cg.getByRole('button', { name: '외롭다고 하세요', exact: true }), '골라서 답해요');
for (let i = 0; i < 3; i++) await tap(cg, cg.getByRole('button', { name: '네, 같아요', exact: true }).nth(i), '지난번 이유와 같은지 확인', { before: 500, after: 300 });
await tap(cg, cg.getByRole('button', { name: /다 골랐어요/ }), '다 골랐어요');
const sk = cg.getByRole('button', { name: '건너뛰기' }); if (await sk.count() && await sk.first().isVisible()) await click(cg, sk.first());
C.mark('저장 전 확인'); await sleep(1200);
const chg = cg.locator('div.field', { has: cg.locator('.chg') }).first();
const el = await chg.elementHandle(); await el.evaluate((e) => e.scrollIntoView({ behavior: 'smooth', block: 'start' })); await sleep(900);
C.mark('근거');
spot(cg, '바뀐 점마다 근거(어르신 말씀)를 붙여요', chg); await sleep(3600); unspot();
await cg.getByRole('button', { name: /저장하고 업무일지 보기/ }).evaluate((e) => e.scrollIntoView({ behavior: 'smooth', block: 'end' })); await sleep(1300);
await tap(cg, cg.getByRole('button', { name: /저장하고 업무일지 보기/ }), '확인하고 저장', { after: 200 });
C.mark('저장 누름');
await cg.getByText(/기록을 저장했어요/).waitFor({ timeout: 60000 }); await sleep(500);
const log = cg.locator('td.f10-log').first(); const le = await log.elementHandle(); await le.evaluate((e) => e.scrollIntoView({ behavior: 'smooth', block: 'center' })); await sleep(900);
C.mark('업무일지');
spot(cg, '업무일지 초안 · 서식 제10호', cg.locator('div.f10').first()); await sleep(1500);
spot(cg, 'AI가 쓴 업무내용 · 고칠 수 있어요', log); await sleep(2600); unspot();
C.mark('끝'); await sleep(300);
DONE = true; await sleep(150);
const vp = await cg.video().path(); await ctx.close(); await browser.close();
fs.renameSync(vp, `${OUT}/cg.webm`);
fs.writeFileSync(`${OUT}/events.json`, JSON.stringify({ events, spots }, null, 1));
console.log('완료:', OUT);
