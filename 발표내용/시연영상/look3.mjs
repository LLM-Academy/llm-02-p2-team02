// 생활지원사 화면: 메모 입력 화면까지만 들어가 봐요 (저장·메모 완료는 누르지 않음).
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('.profiles/caregiver', { headless: true, channel: 'msedge', viewport: { width: 430, height: 900 } });
const page = ctx.pages()[0] ?? await ctx.newPage();
const api = [];
page.on('response', r => { const u = new URL(r.url()); if (u.pathname.startsWith('/api/')) api.push(`${r.request().method()} ${u.pathname}${u.search} ${r.status()}`); });
await page.goto('https://llm-02-p2-team02.vercel.app/caregiver', { waitUntil: 'networkidle' });
console.log('localStorage keys:', await page.evaluate(() => Object.keys(localStorage)));
await page.getByText('방문 기록 시작하기').click();
await page.waitForTimeout(2500);
await page.screenshot({ path: '둘러보기/caregiver_목록.png', fullPage: true });
console.log('--- 목록\n' + (await page.innerText('body')).slice(0, 2500));
console.log('--- api\n' + api.join('\n'));
await ctx.close();
