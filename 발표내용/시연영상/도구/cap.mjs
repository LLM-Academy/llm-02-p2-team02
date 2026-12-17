// 3~6장면에 쓸 앱 화면 사진을 담아요 (내 컴퓨터 예시 모드). node cap.mjs <영상폴더> <저장폴더> [s3,s4,s5,s6]
import { createRequire } from 'module'; import fs from 'fs';
const [proj, out, only = 's3,s4,s5,s6'] = process.argv.slice(2);
const { chromium } = createRequire(proj + '/package.json')('playwright');
const B = 'http://localhost:3210';
fs.mkdirSync(out, { recursive: true });
const line = (f) => fs.readFileSync(`${proj}/${f}`, 'utf8').split(/\r?\n/).find((l) => l.startsWith('const MEMO'));
const memo = (f) => { const v = new Function(line(f) + '; return MEMO;')(); return Array.isArray(v) ? v.join(' ') : v; };
const M = {
  s3_memo: [['memo', '#memo'], ['card', '*', '방문을 마쳤으면', 380, 200]],
  s3_ask: [['item', 'section.ask-item'], ['opt', 'button', '외롭다고 하세요']],
  s4_before: [['meal', '*', '끓여 둔 죽이 반 넘게 남아 있었고요”', 390, 100], ['meal2', '*', '한 끼 양', 390, 100], ['ev1', '*', '근거 · “끓여'], ['ev2', '*', '근거 · “어제'], ['save', 'button', '저장하고 업무일지']],
  s3_log: [['saved', '*', '기록을 저장했어요', 380], ['sum', 'td.f10-log textarea, .f10 textarea'], ['log', 'td.f10-log'], ['raw', '*', '메모 원문']],
  s4_arrive: [['n1', 'button.activity-notice.w01'], ['n2', 'button.activity-notice', '다시 계산']],
  s5_memo: [['memo', '#memo'], ['done', 'button', '메모 완료']],
  s5_saved: [['saved', '*', '기록을 저장했어요', 380]],
  s5_popup: [['pop', '*', '담당 생활지원사', 480, 300], ['why', '*', '오른쪽 다리를 못', 440, 80]],
  s5_list: [['tel', '*', '유선 보고', 100, 60], ['doc', '*', '서류 보고', 100, 60], ['card', '*', '어르신 댁에 가 보니', 1100, 150], ['note', '*', '시스템은 신고·보고를']],
  s5_13: [['note', '*', '제출은 사람이 직접', 600, 30], ['title', '*', '서식 제13호']],
  s6_today: [['head', '*', '식사 변화를 확인해', 700, 50], ['rec', '*', '잇몸이 아프다고', 300, 200], ['row', '*', '새로 들어옴', 370, 60], ['link', 'button', '연계 추천']],
  s6_link: [['inst', 'article.lc'], ['prog', '*', '확인해 볼 지원 사업', 1100, 200], ['pick', 'button', '이 후보 선택'], ['why', '*', '고른 이유']],
  s6_confirm: [['inst', '*', '선택한 연계', 1000, 100], ['msg', '*', '연계를 등록했어요']],
};
const boxFile = `${out}/boxes.json`;
const boxes = fs.existsSync(boxFile) ? JSON.parse(fs.readFileSync(boxFile)) : {};
const br = await chromium.launch({ channel: 'chrome' });
const HIDE = 'nextjs-portal{display:none!important} ::-webkit-scrollbar{display:none}';
const ctxNew = async () => {
  const ctx = await br.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, locale: 'ko-KR' });
  const sw = await ctx.newPage(); const cg = await ctx.newPage(); await cg.setViewportSize({ width: 430, height: 900 });
  for (const p of [sw, cg]) p.setDefaultTimeout(12000);
  return { ctx, sw, cg };
};
const open = async (p, path) => {
  await p.goto(B + path, { waitUntil: 'networkidle', timeout: 90000 }); await p.addStyleTag({ content: HIDE });
  const s = p.getByRole('button', { name: '건너뛰기' }); if (await s.count() && await s.first().isVisible()) await s.first().click();
  await p.waitForTimeout(800);
};
const shot = async (p, name, targets = {}) => {
  await p.waitForTimeout(700);
  boxes[name] = {};
  for (const [k, loc] of Object.entries(targets)) {
    try { const b = await loc.first().boundingBox({ timeout: 2000 }); if (b) boxes[name][k] = [b.x, b.y, b.width, b.height].map(Math.round); } catch {}
  }
  const want = M[name] ?? [];
  const got = await p.evaluate((want) => want.map(([key, sel, text, minW, minH]) => {
    const all = [...document.querySelectorAll(sel)].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && (!text || (e.textContent + (e.value ?? '')).includes(text)); });
    let e = text ? all.at(-1) : all[0]; if (text) { let best = all[0]; for (const x of all) if (best.contains(x)) best = x; e = best; }
    while (e && e.parentElement && (e.getBoundingClientRect().width < (minW ?? 0) || e.getBoundingClientRect().height < (minH ?? 0))) e = e.parentElement;
    if (!e) return [key, null]; const r = e.getBoundingClientRect(), s = getComputedStyle(e);
    return [key, [r.x, r.y, r.width, r.height].map((v) => +v.toFixed(1)), parseFloat(s.borderTopLeftRadius) || 0, e.tagName + '.' + String(e.className).slice(0, 30)];
  }), want);
  console.log('측정', name, JSON.stringify(got)); boxes[name].exact = got;
  await p.screenshot({ path: `${out}/${name}.png` });
  fs.writeFileSync(boxFile, JSON.stringify(boxes, null, 1));
  console.log('찍음', name, JSON.stringify(boxes[name]));
};
const say = async (p, tag) => console.log(tag, (await p.locator('body').innerText()).split('\n').filter((x) => /연속|4주 중|보고 기한|유선 보고|신고 순서|메모를 정리했어요/.test(x)).slice(0, 8).join(' | '));
const toMemo = async (cg, who) => {
  await cg.getByRole('button', { name: /방문 기록 시작하기/ }).click();
  await cg.locator('button.row', { hasText: who }).click();
  await cg.getByRole('radio', { name: /방문/ }).click(); await cg.locator('button.met.yes').click();
  await cg.waitForTimeout(600);
};
const waitAI = (cg) => cg.getByText('AI가 메모를 정리하고 있어요').waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
const saveBtn = (cg) => cg.getByRole('button', { name: /저장하고 업무일지 보기/ });
const answerAll = async (cg) => { // 남은 질문을 넘겨서 저장 전 화면까지
  for (let i = 0; i < 8; i++) {
    if (await saveBtn(cg).count()) return;
    for (const n of ['모르겠어요', '건너뛰기']) { const b = cg.getByRole('button', { name: n, exact: true }); if (await b.count() && await b.first().isVisible()) await b.first().click().catch(() => {}); }
    const done = cg.getByRole('button', { name: /다 골랐어요/ }); if (await done.count() && await done.first().isEnabled()) await done.first().click().catch(() => {});
    await cg.waitForTimeout(700);
  }
};
const run = async (id, fn) => { if (!only.includes(id)) return; try { await fn(); } catch (e) { console.log('실패', id, String(e).split('\n').slice(0, 3).join(' ')); } };

// 3장면·4장면: 배끝분 메모 → 질문 → 근거 → 저장 → 업무일지 → 전담 화면 도착
await run('s3', async () => {
  const { ctx, sw, cg } = await ctxNew();
  await open(sw, '/social-worker'); await open(cg, '/caregiver');
  await toMemo(cg, '배끝분');
  await cg.locator('#memo').fill(memo('rec_s3.mjs'));
  await cg.locator('label.lab').first().evaluate((e) => e.scrollIntoView({ block: 'start' }));
  await shot(cg, 's3_memo', { box: cg.locator('label.lab').first().locator('xpath=..'), done: cg.getByRole('button', { name: '메모 완료' }) });
  await cg.getByRole('button', { name: '메모 완료' }).click(); await waitAI(cg); await cg.waitForTimeout(1200);
  await cg.locator('section.ask-item').first().evaluate((e) => e.scrollIntoView({ block: 'center' })).catch(() => {});
  await shot(cg, 's3_ask', { box: cg.locator('section.ask-item') });
  await cg.getByRole('button', { name: '외롭다고 하세요', exact: true }).click();
  for (let i = 0; i < 3; i++) await cg.getByRole('button', { name: '네, 같아요', exact: true }).nth(i).click().catch(() => {});
  await cg.getByRole('button', { name: /다 골랐어요/ }).click().catch(() => {});
  await cg.waitForTimeout(800); await answerAll(cg); await cg.waitForTimeout(800);
  const chg = cg.locator('div.field', { has: cg.locator('.chg') }).first();
  await chg.evaluate((e) => e.scrollIntoView({ block: 'start' }));
  await shot(cg, 's3_evid', { box: chg });
  await cg.evaluate(() => { window.scrollTo(0, 0); document.querySelectorAll('*').forEach((e) => { if (e.scrollTop) e.scrollTop = 0; }); });
  await shot(cg, 's4_before', { box: saveBtn(cg) });
  await saveBtn(cg).click(); await cg.getByText(/기록을 저장했어요/).waitFor({ timeout: 60000 });
  await shot(cg, 's4_saved', { box: cg.getByText(/기록을 저장했어요/) });
  await sw.bringToFront();
  await sw.waitForFunction(() => /메모를 정리했어요/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {});
  await say(sw, '전담 도착:');
  await shot(sw, 's4_arrive', { box: sw.locator('button.activity-notice.w01') });
  await cg.bringToFront();
  const tm = cg.locator('div.f10 input').first(); console.log('시각칸', await tm.getAttribute('type'), await cg.locator('div.f10 input').count());
  const end = await cg.locator('div.f10 input').nth(1).inputValue(); const [hh, mm] = end.split(':').map(Number); const st = hh * 60 + mm - 40; await tm.fill(`${String(Math.floor(st / 60)).padStart(2, '0')}:${String(st % 60).padStart(2, '0')}`); await tm.blur();
  await cg.locator('td.f10-log').first().evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await shot(cg, 's3_log', { box: cg.locator('td.f10-log'), table: cg.locator('div.f10') });
  await ctx.close();
});

// 5장면: 권순옥 넘어짐 → 긴급 → 보고 기한 → 제13호 초안
await run('s5', async () => {
  const { ctx, sw, cg } = await ctxNew();
  await open(sw, '/social-worker'); await open(cg, '/caregiver');
  await toMemo(cg, '권순옥');
  await cg.locator('#memo').fill(memo('rec_s5.mjs'));
  await cg.locator('label.lab').first().evaluate((e) => e.scrollIntoView({ block: 'start' }));
  await shot(cg, 's5_memo', { box: cg.locator('label.lab').first().locator('xpath=..') });
  await cg.getByRole('button', { name: '메모 완료' }).click(); await waitAI(cg); await cg.waitForTimeout(1200);
  const yes = cg.getByRole('button', { name: /네, 긴급이에요/ });
  if (await yes.count() && await yes.first().isVisible()) { await shot(cg, 's5_ask', { box: yes.first().locator('xpath=ancestor::section[1]') }); await yes.first().click(); }
  await answerAll(cg);
  await saveBtn(cg).click(); await cg.getByText(/기록을 저장했어요/).waitFor({ timeout: 60000 }).catch(() => {});
  await sw.bringToFront();
  await cg.bringToFront(); await shot(cg, 's5_saved', {}); await sw.bringToFront();
  const go = sw.getByRole('button', { name: '지금 확인하기' }); await go.waitFor({ timeout: 30000 });
  await shot(sw, 's5_popup', { box: go.locator('xpath=ancestor::*[contains(@class,"modal") or @role="dialog" or @role="alertdialog"][1]') });
  await go.click(); await sw.waitForTimeout(1500);
  await say(sw, '긴급 화면:');
  await shot(sw, 's5_list', { dead: sw.getByText(/유선 보고/).first().locator('xpath=..'), order: sw.getByText(/신고 순서/).first().locator('xpath=..'), name: sw.getByText('권순옥 어르신') });
  await sw.getByRole('button', { name: '입원·사고 처리함' }).first().click();
  await sw.getByRole('button', { name: '다 확인했어요' }).waitFor({ timeout: 30000 });
  await shot(sw, 's5_13', { box: sw.locator('.modal') });
  await ctx.close();
});

// 6장면: (메모 저장 뒤) 배끝분 → 4주 중 3주 → 연계 추천 → 채택
await run('s6', async () => {
  const { ctx, sw, cg } = await ctxNew();
  await open(sw, '/social-worker'); await open(cg, '/caregiver');
  await toMemo(cg, '배끝분'); await cg.locator('#memo').fill(memo('rec_s3.mjs'));
  await cg.getByRole('button', { name: '메모 완료' }).click(); await waitAI(cg); await cg.waitForTimeout(1200);
  await cg.getByRole('button', { name: '외롭다고 하세요', exact: true }).click();
  for (let i = 0; i < 3; i++) await cg.getByRole('button', { name: '네, 같아요', exact: true }).nth(i).click().catch(() => {});
  await cg.getByRole('button', { name: /다 골랐어요/ }).click().catch(() => {}); await cg.waitForTimeout(800); await answerAll(cg);
  await saveBtn(cg).click(); await cg.getByText(/기록을 저장했어요/).waitFor({ timeout: 60000 });
  await sw.bringToFront(); await sw.waitForTimeout(4000);
  const more = sw.getByRole('button', { name: /더 보기 \(/ }); if (await more.count()) await more.first().click();
  await sw.locator('button, li, div[role=button]').filter({ hasText: /^\s*\d*\s*배끝분 어르신/ }).first().click();
  await sw.waitForTimeout(9000); // 알림 글이 사라질 때까지
  await say(sw, '배끝분:');
  await shot(sw, 's6_today', { head: sw.getByText(/변화를 확인해 주세요/).first().locator('xpath=ancestor::*[2]'), bars: sw.getByText('함께 볼 변화').first().locator('xpath=ancestor::*[2]'), link: sw.getByRole('button', { name: /연계 추천/ }) });
  await sw.getByRole('button', { name: /연계 추천/ }).first().click(); await sw.waitForTimeout(1500);
  const see = sw.getByRole('button', { name: '연계 추천 보기' }); if (await see.count()) await see.first().click();
  await sw.waitForTimeout(6000);
  await say(sw, '연계 추천:');
  const pick = sw.getByRole('button', { name: '이 후보 선택' }).first();
  await shot(sw, 's6_link', { pick, inst: pick.locator('xpath=ancestor::*[2]'), prog: sw.getByText('확인해 볼 지원 사업').first().locator('xpath=ancestor::section[1]'), hand: sw.getByText(/기록을 읽고 맞을 만한/).first().locator('xpath=..') });
  await pick.click(); await sw.waitForTimeout(1500);
  await shot(sw, 's6_confirm', {});
  console.log('버튼:', (await sw.getByRole('button').allInnerTexts()).join(' / ').replace(/\n/g, ' ').slice(0, 700));
  await ctx.close();
});
await br.close();
