// 연습(로컬 예시 모드): 메모 한 건을 끝까지 넣어 보며 단계마다 화면과 글자를 남겨요.  사용: node rehearse1.mjs 일반|긴급
import { chromium } from 'playwright';
const BASE = 'http://localhost:3100';
const kind = process.argv[2] || '일반';
const C = { 일반: { who: '황귀남', memo: '어르신 댁 방문했습니다. 점심은 밥을 반 공기만 드셨습니다. 입맛이 없다고 하십니다. 그 외에는 평소와 같으셨습니다.' },
            긴급: { who: '윤동수', memo: '어르신 댁에 가 보니 화장실 앞에 넘어져 계셨습니다. 오른쪽 다리를 못 움직이셔서 119를 불렀고, 병원에 입원하셨습니다.' } }[kind];
const browser = await chromium.launch({ headless: true, channel: 'msedge' });
const ctx = await browser.newContext();
const cg = await ctx.newPage(); await cg.setViewportSize({ width: 430, height: 900 });
const sw = await ctx.newPage(); await sw.setViewportSize({ width: 1440, height: 900 });
let n = 0;
const snap = async (p, name, len = 900) => { n++; await p.screenshot({ path: `연습/${kind}_${String(n).padStart(2, '0')}_${name}.png` }); const t = (await p.innerText('body')).replace(/\n+/g, ' / '); console.log(`\n[${n} ${name}] ${t.slice(0, len)}`); };
const btns = async (p) => console.log('  버튼:', (await p.locator('button:visible').allInnerTexts()).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | ').slice(0, 700));
await sw.goto(BASE + '/social-worker', { waitUntil: 'networkidle' });
await cg.goto(BASE + '/caregiver', { waitUntil: 'networkidle' });
await cg.getByText('방문 기록 시작하기').click(); await cg.waitForTimeout(600);
await cg.locator('button.row', { hasText: C.who }).click(); await cg.waitForTimeout(600);
await cg.getByRole('radio', { name: /방문/ }).click();
await cg.locator('button.met.yes').click(); await cg.waitForTimeout(400); await snap(cg, 'cg_메모칸', 500);
await cg.locator('#memo').fill(C.memo);
await cg.getByRole('button', { name: '메모 완료' }).click();
await cg.waitForTimeout(300); await snap(cg, 'cg_정리중', 300);
await cg.waitForTimeout(5000); await snap(cg, 'cg_정리뒤', 1800); await btns(cg);
// 이유 묻기 화면이면 첫 질문의 첫 버튼을 고르고 넘어가요
for (let i = 0; i < 4; i++) {
  const done = cg.getByRole('button', { name: /다 골랐어요|개 더 골라/ });
  if (!(await done.count())) break;
  const opt = cg.locator('button[aria-pressed="false"]:visible').first();
  if (await done.isDisabled() && await opt.count()) { console.log('  고름:', await opt.innerText()); await opt.click(); await cg.waitForTimeout(300); continue; }
  await snap(cg, 'cg_이유고름', 900); await done.click(); await cg.waitForTimeout(800); break;
}
const skip = cg.getByRole('button', { name: '건너뛰기' });
if (await skip.count()) { await snap(cg, 'cg_한마디더', 600); await skip.click(); await cg.waitForTimeout(600); }
const yes = cg.getByRole('button', { name: /네, 긴급이에요/ });
if (await yes.count()) { await snap(cg, 'cg_긴급질문', 900); await yes.first().click(); await cg.waitForTimeout(500); }
await snap(cg, 'cg_저장전확인', 2200); await btns(cg);
await cg.screenshot({ path: `연습/${kind}_저장전확인_전체.png`, fullPage: true });
await cg.getByRole('button', { name: /저장하고 업무일지 보기/ }).click();
await cg.waitForTimeout(2500); await snap(cg, 'cg_업무일지', 1500); await btns(cg);
await cg.screenshot({ path: `연습/${kind}_업무일지_전체.png`, fullPage: true });
// 전담복지사 화면: 창을 다시 눌렀을 때처럼
await sw.bringToFront(); await sw.evaluate(() => window.dispatchEvent(new Event('focus'))); await sw.waitForTimeout(2500);
await snap(sw, 'sw_반영뒤', 2600); await btns(sw);
await sw.screenshot({ path: `연습/${kind}_sw_전체.png`, fullPage: true });
await ctx.storageState({ path: `연습/state_${kind}.json` });
await browser.close();
