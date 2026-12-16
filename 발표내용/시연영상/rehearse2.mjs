// 연습(로컬): 저장 뒤 전담복지사 화면에서 이어지는 단계들을 눌러 보며 화면과 글자를 남겨요.
import { chromium } from 'playwright';
const BASE = 'http://localhost:3100';
const browser = await chromium.launch({ headless: true, channel: 'msedge' });
const dump = async (p, name, len = 1500, sel = 'body') => { await p.screenshot({ path: `연습/sw_${name}.png` }); console.log(`\n[${name}] ` + (await p.locator(sel).first().innerText()).replace(/\n+/g, ' / ').slice(0, len)); };
{ // 긴급
  const ctx = await browser.newContext({ storageState: '연습/state_긴급.json', viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(); await p.goto(BASE + '/social-worker', { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
  console.log('팝업 버튼:', await p.getByRole('button', { name: '지금 확인하기' }).count());
  if (await p.getByRole('button', { name: '지금 확인하기' }).count()) await p.getByRole('button', { name: '지금 확인하기' }).click();
  else await p.getByRole('button', { name: /^긴급/ }).first().click();
  await p.waitForTimeout(1200); await dump(p, '긴급페이지', 1800, 'main');
  await p.getByRole('button', { name: '입원·사고 처리함' }).first().click(); await p.waitForTimeout(1500); await dump(p, '처리뒤', 2500, 'main');
  console.log('  클래스:', await p.evaluate(() => [...document.querySelectorAll('[class*="drawer"],[class*="f13"],[role="dialog"]')].map(e => e.className).slice(0, 8)));
  const ok = p.getByRole('button', { name: '다 확인했어요' }); console.log('다 확인했어요:', await ok.count());
  await p.screenshot({ path: '연습/sw_13호.png' });
  await ctx.close(); }
{ // 일반
  const ctx = await browser.newContext({ storageState: '연습/state_일반.json', viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(); await p.goto(BASE + '/social-worker', { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
  await p.getByText('변화 보기').click(); await p.waitForTimeout(800); await dump(p, '비서_펼침', 700, '[class*="assistant"],[class*="care"],main');
  const s = p.getByPlaceholder(/어르신 찾기/); await s.fill('황귀남'); await p.waitForTimeout(900); await p.screenshot({ path: '연습/sw_검색.png' });
  console.log('  검색 뒤 황귀남 보이는 곳:', await p.getByText('황귀남').count());
  await p.getByText('황귀남').nth(1).click().catch(e => console.log('클릭 실패', e.message.slice(0, 80))); await p.waitForTimeout(1200);
  await dump(p, '일반_상세', 1600, 'main');
  await ctx.close(); }
await browser.close();
