// 로그인된 상태로 두 화면을 열어 보기만 해요 (아무것도 누르지 않음).
import { chromium } from 'playwright';
const roles = [
  { name: 'caregiver', dir: '.profiles/caregiver', vp: { width: 430, height: 900 } },
  { name: 'socialworker', dir: '.profiles/socialworker', vp: { width: 1440, height: 900 } },
];
for (const r of roles) {
  const ctx = await chromium.launchPersistentContext(r.dir, { headless: true, channel: 'msedge', viewport: r.vp });
  const page = ctx.pages()[0] ?? await ctx.newPage();
  const t0 = Date.now();
  await page.goto('https://llm-02-p2-team02.vercel.app/', { waitUntil: 'networkidle' });
  console.log(`== ${r.name} url=${page.url()} load=${Date.now() - t0}ms`);
  await page.screenshot({ path: `둘러보기/${r.name}_첫화면.png`, fullPage: true });
  console.log((await page.innerText('body')).slice(0, 2500));
  await ctx.close();
}
