// 전담복지사 화면을 열어 보기만 해요.
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('.profiles/socialworker', { headless: true, channel: 'msedge', viewport: { width: 1440, height: 900 } });
const page = ctx.pages()[0] ?? await ctx.newPage();
const api = [];
page.on('response', r => { const u = new URL(r.url()); if (u.pathname.startsWith('/api/')) api.push(`${r.request().method()} ${u.pathname} ${r.status()} ${Date.now() - t0}ms`); });
const t0 = Date.now();
await page.goto('https://llm-02-p2-team02.vercel.app/social-worker', { waitUntil: 'networkidle' });
console.log('url', page.url(), 'load', Date.now() - t0, 'ms');
await page.waitForTimeout(1500);
await page.screenshot({ path: '둘러보기/socialworker_첫화면.png' });
await page.screenshot({ path: '둘러보기/socialworker_첫화면_전체.png', fullPage: true });
console.log((await page.innerText('body')).slice(0, 4500));
console.log('--- api\n' + api.join('\n'));
await ctx.close();
