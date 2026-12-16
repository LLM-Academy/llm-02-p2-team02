// 시연 녹화 프로그램. 사람이 쓰는 속도로 두 화면을 움직이며 녹화하고, 단계별 시각을 적어 둬요.
// 사용:  node record.mjs 일반 local     (내 컴퓨터 연습용 앱, 브라우저 안에만 저장)
//        node record.mjs 긴급 local
//        node record.mjs 일반 live      (실제 사이트. 팀 테스트 DB에 저장돼요. 재훈 님 확인 뒤에만!)
import { chromium } from 'playwright';
import fs from 'node:fs';

const kind = process.argv[2] || '일반';
const mode = process.argv[3] || 'local';
const LIVE = mode === 'live';
const BASE = LIVE ? 'https://llm-02-p2-team02.vercel.app' : 'http://localhost:3100';
const OUT = `녹화원본/${mode}_${kind}`;
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const CASE = {
  일반: { who: '황귀남', memo: ['어르신 댁 방문했습니다.', '점심은 밥을 반 공기만 드셨습니다.', '입맛이 없다고 하십니다.', '그 외에는 평소와 같으셨습니다.'], reason: '입맛이 없대요' },
  긴급: { who: '윤동수', memo: ['어르신 댁에 가 보니 화장실 앞에 넘어져 계셨습니다.', '오른쪽 다리를 못 움직이셔서 119를 불렀고,', '병원에 입원하셨습니다.'] },
}[kind];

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
  const n = Math.max(8, Math.round(ms / 30));
  for (let i = 0; i < n; i++) { await page.mouse.wheel(0, dy / n); await sleep(30); }
  await sleep(250);
}
async function speak(page, sentences) { // 말하는 속도로 글자가 채워지게
  for (const s of sentences) {
    for (const w of s.split(' ')) { await page.keyboard.insertText(w + ' '); await sleep(rnd(190, 330)); }
    await sleep(rnd(380, 560));
  }
}

// ───────── 브라우저 준비 ─────────
const launch = { headless: true, channel: 'msedge' };
let cg, sw, closers = [];
if (LIVE) {
  const c1 = await chromium.launchPersistentContext('.profiles/caregiver', { ...launch, viewport: CG_VP, recordVideo: { dir: OUT, size: CG_VP } });
  const c2 = await chromium.launchPersistentContext('.profiles/socialworker', { ...launch, viewport: VIDEO, recordVideo: { dir: OUT, size: VIDEO } });
  await c1.addInitScript(CURSOR_JS); await c2.addInitScript(CURSOR_JS);
  cg = await c1.newPage(); sw = await c2.newPage(); closers = [c1, c2];
} else {
  const browser = await chromium.launch(launch);
  const ctx = await browser.newContext({ viewport: VIDEO, recordVideo: { dir: OUT, size: VIDEO } });
  await ctx.addInitScript(CURSOR_JS);
  cg = await ctx.newPage(); sw = await ctx.newPage(); await cg.setViewportSize(CG_VP);
  closers = [ctx, browser];
}
const T0 = Date.now(); // 두 화면 녹화가 (거의) 같이 시작해요
const C = tracker(cg, 'cg', T0), S = tracker(sw, 'sw', T0);
const refreshSW = async () => { await sw.bringToFront(); await sw.evaluate(() => window.dispatchEvent(new Event('focus'))); };

await sw.goto(BASE + '/social-worker', { waitUntil: 'networkidle' });
await cg.goto(BASE + '/caregiver', { waitUntil: 'networkidle' });
await cg.bringToFront();
await sleep(1500);

// ───────── 생활지원사 화면 ─────────
C.mark('홈');
await sleep(1600);
await click(cg, cg.getByRole('button', { name: /방문 기록 시작하기/ }));
C.mark('목록');
await sleep(900);
await look(cg, cg.locator('button.row', { hasText: C_who() }), 500);
await click(cg, cg.locator('button.row', { hasText: C_who() }));
C.mark('방식 고르기');
await sleep(700);
await click(cg, cg.getByRole('radio', { name: /방문/ }), { after: 450 });
await click(cg, cg.locator('button.met.yes'));
C.mark('메모 칸');
await sleep(600);
await click(cg, cg.locator('#memo'), { after: 500 });
C.mark('메모 말하기 시작');
await speak(cg, CASE.memo);
C.mark('메모 말하기 끝');
await sleep(900);
await click(cg, cg.getByRole('button', { name: '메모 완료' }), { after: 200 });
C.mark('메모 완료 누름');
const tAi = Date.now();
await cg.getByText('AI가 메모를 정리하고 있어요').waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
await cg.getByText('AI가 메모를 정리하고 있어요').waitFor({ state: 'hidden', timeout: 60000 });
const aiSec = (Date.now() - tAi) / 1000;
C.mark(`AI 정리 끝 (${aiSec.toFixed(1)}초)`);
await sleep(1400);

if (await cg.getByRole('button', { name: /개 더 골라|다 골랐어요/ }).count()) {
  C.mark('이유 묻기');
  await look(cg, cg.getByText(/이유를 말씀하셨나요/).first(), 1300);
  await click(cg, cg.getByRole('button', { name: CASE.reason || '모르겠어요', exact: true }), { after: 700 });
  C.mark('이유 고름');
  await click(cg, cg.getByRole('button', { name: /다 골랐어요/ }));
  const skip = cg.getByRole('button', { name: '건너뛰기' });
  if (await skip.count()) await click(cg, skip);
}
const yes = cg.getByRole('button', { name: /네, 긴급이에요/ });
if (await yes.count()) { C.mark('긴급 의심 질문'); await sleep(1200); await click(cg, yes.first()); }

C.mark('저장 전 확인');
await sleep(2200);
await scrollBy(cg, 380, 1700); await sleep(1300);
C.mark('저장 전 확인 · 아래쪽');
await scrollBy(cg, 520, 1900); await sleep(1300);
await scrollBy(cg, 900, 1600); await sleep(700);
await click(cg, cg.getByRole('button', { name: /저장하고 업무일지 보기/ }), { before: 500, after: 200 });
C.mark('저장 누름');
const tSave = Date.now();
await cg.getByText(/기록을 저장했어요/).waitFor({ timeout: 60000 });
const saveSec = (Date.now() - tSave) / 1000;
C.mark(`저장됨 (${saveSec.toFixed(1)}초)`);
await sleep(1800);
await scrollBy(cg, 300, 1400);
C.mark('업무일지 확인');
await sleep(1500);

// ───────── 전담복지사 화면 ─────────
const tSw = Date.now();
await refreshSW();
S.mark('다시 읽기');
if (kind === '긴급') {
  await sw.getByRole('button', { name: '지금 확인하기' }).waitFor({ timeout: 30000 });
  S.mark(`긴급 팝업 뜸 (${((Date.now() - tSw) / 1000).toFixed(1)}초)`);
  await sleep(2600);
  await look(sw, sw.getByText(/시스템은 신고·보고를 대신하지/).first(), 1500);
  await click(sw, sw.getByRole('button', { name: '지금 확인하기' }));
  S.mark('긴급 페이지');
  await sleep(1800);
  await look(sw, sw.getByText('방금 들어옴').first(), 1500);
  await look(sw, sw.getByText(/신고 순서/).first(), 1500);
  await click(sw, sw.getByRole('button', { name: '입원·사고 처리함' }).first(), { before: 600 });
  S.mark('입원·사고 처리함 누름');
  await sw.getByRole('button', { name: '다 확인했어요' }).waitFor({ timeout: 30000 });
  S.mark('제13호 초안 열림');
  await sleep(2200);
  const m = await sw.locator('.modal').first().boundingBox();
  if (m) { await moveTo(sw, m.x + m.width / 2, m.y + m.height / 2); await scrollBy(sw, 420, 2000); await sleep(1400); await scrollBy(sw, 600, 2000); await sleep(1000); }
  await click(sw, sw.getByRole('button', { name: '다 확인했어요' }), { before: 600 });
  S.mark('다 확인했어요 누름');
  await sleep(2500);
} else {
  await sw.getByText(new RegExp(CASE.who + ' 어르신 · 오늘의 순위')).first().waitFor({ timeout: 30000 });
  S.mark(`AI 비서 칸에 반영됨 (${((Date.now() - tSw) / 1000).toFixed(1)}초)`);
  await sleep(1200);
  await look(sw, sw.getByText(new RegExp(CASE.who + ' 어르신 · 오늘의 순위')).first(), 1900);
  await click(sw, sw.getByText('변화 보기').first());
  S.mark('어르신별 변화 펼침');
  await sleep(2000);
  await click(sw, sw.getByText('순위 근거 확인').first(), { before: 600 });
  S.mark('순위 근거 확인');
  await sleep(2800);
  const row = sw.locator('.sel, .on, [aria-current]').filter({ hasText: CASE.who }).first();
  if (await row.count()) await look(sw, row, 1800);
  await sleep(1500);
}
S.mark('끝');

function C_who() { return CASE.who; }
const files = { cg: await cg.video().path(), sw: await sw.video().path() };
for (const c of closers) await c.close();
fs.renameSync(files.cg, `${OUT}/cg.webm`); fs.renameSync(files.sw, `${OUT}/sw.webm`);
fs.writeFileSync(`${OUT}/events.json`, JSON.stringify({ kind, mode, base: BASE, who: CASE.who, memo: CASE.memo.join(' '), aiSec, saveSec, events }, null, 2));
console.log('완료:', OUT);
