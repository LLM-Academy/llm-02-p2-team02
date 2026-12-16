// 전담복지사(S-01) 창만 다시 로그인해요. 비밀번호는 사람이 직접 넣어요.
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext('.profiles/socialworker', {
  headless: false, channel: 'msedge', viewport: null,
  args: ['--window-position=200,0', '--window-size=800,900'],
});
await ctx.clearCookies();
const page = ctx.pages()[0] ?? await ctx.newPage();
await page.goto('https://llm-02-p2-team02.vercel.app/login', { waitUntil: 'networkidle' });
const sel = page.locator('select');
await sel.selectOption({ value: 'S-01' });
await page.waitForTimeout(500);
console.log('골라진 계정:', await sel.inputValue());
await page.waitForURL(u => !u.pathname.startsWith('/login'), { timeout: 30 * 60 * 1000 });
await page.waitForTimeout(2500);
console.log('로그인 됨 ->', page.url());
await ctx.close();
