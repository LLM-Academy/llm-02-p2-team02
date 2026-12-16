// 녹화용 창 두 개를 띄워요. 비밀번호는 사람이 직접 넣어요. 둘 다 들어가면 로그인 상태를 저장하고 닫혀요.
import { chromium } from 'playwright';
const URL = 'https://llm-02-p2-team02.vercel.app/login';
const roles = [
  { id: 'W-01', dir: '.profiles/caregiver', x: 0 },
  { id: 'S-01', dir: '.profiles/socialworker', x: 760 },
];
const open = async (r) => {
  const ctx = await chromium.launchPersistentContext(r.dir, {
    headless: false, channel: 'msedge', viewport: null,
    args: [`--window-position=${r.x},0`, '--window-size=750,900'],
  });
  const page = ctx.pages()[0] ?? await ctx.newPage();
  await page.goto(URL);
  if (page.url().includes('/login')) {
    await page.selectOption('select', r.id).catch(() => {});
    console.log(`[${r.id}] 로그인 기다리는 중`);
    await page.waitForURL(u => !u.pathname.startsWith('/login'), { timeout: 30 * 60 * 1000 });
  }
  console.log(`[${r.id}] 로그인 됨 -> ${page.url()}`);
  await page.waitForTimeout(2000);
  await ctx.close();
};
await Promise.all(roles.map(open));
console.log('둘 다 완료');
