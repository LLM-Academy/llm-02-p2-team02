import { chromium } from 'playwright';
for (const d of ['caregiver', 'socialworker']) {
  const ctx = await chromium.launchPersistentContext(`.profiles/${d}`, { headless: true, channel: 'msedge', viewport: { width: 1440, height: 900 } });
  const page = ctx.pages()[0] ?? await ctx.newPage();
  await page.goto('https://llm-02-p2-team02.vercel.app/social-worker', { waitUntil: 'networkidle' });
  console.log(`== profile ${d} -> ${page.url()}`);
  const ck = await ctx.cookies(); console.log(ck.map(c => `${c.name} (len ${c.value.length}, exp ${c.expires > 0 ? new Date(c.expires * 1000).toISOString() : 'session'})`).join('; '));
  if (page.url().includes('social-worker')) { await page.screenshot({ path: `둘러보기/socialworker_첫화면_${d}.png`, fullPage: true }); console.log((await page.innerText('body')).slice(0, 3000)); }
  await ctx.close();
}
