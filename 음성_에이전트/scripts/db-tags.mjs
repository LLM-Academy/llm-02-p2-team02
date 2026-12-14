// 태그를 표와 칸으로 나눠요.  실행: npm run db:tags  (npm run db:all 을 먼저 해요)
// 여러 번 실행해도 괜찮아요. 기록을 지우지 않아요. 열쇠 값은 화면에 보여 주지 않아요.
import { readFileSync } from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";

const here = path.resolve(import.meta.dirname, "..");
const stop = (message) => { console.error(`\n[멈춤] ${message}`); process.exit(1); };
const env = parseEnv(readFileSync(path.join(here, ".env.local"), "utf8"));
const base = process.env.CLOUDFLARE_API_BASE || "https://api.cloudflare.com/client/v4";
const url = `${base}/accounts/${encodeURIComponent(env.CLOUDFLARE_ACCOUNT_ID ?? "")}/d1/database/${encodeURIComponent(env.CLOUDFLARE_D1_DATABASE_ID ?? "")}/query`;

async function run(what, sql) {
  let res, data;
  try {
    res = await fetch(url, {
      method: "POST", body: JSON.stringify({ sql }), signal: AbortSignal.timeout(60_000),
      headers: { Authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN}`, "Content-Type": "application/json" },
    });
    data = await res.json();
  } catch {
    stop(`${what}: Cloudflare에 연결하지 못했어요.`);
  }
  if (!res.ok || !data.success) stop(`${what}: ${(data?.errors ?? []).map((e) => e.message).join(", ") || res.status}`);
  return data.result.at(-1)?.results ?? [];
}

// 1. 먼저 있어야 하는 표
const names = (await run("확인", "SELECT name FROM sqlite_master WHERE type = 'table'")).map((r) => r.name);
for (const t of ["방문기록", "어르신", "긴급"]) if (!names.includes(t)) stop(`${t} 표가 없어요. npm run db:all 을 먼저 해 주세요.`);
const [{ n: before }] = await run("확인", 'SELECT count(*) AS n FROM "방문기록"');

// 2. 방문기록에 새 칸
const has = (await run("칸 확인", "SELECT name FROM pragma_table_info('방문기록')")).map((r) => r.name);
for (const column of ["통화_상대", "끼니"]) if (!has.includes(column)) await run("칸 더하기", `ALTER TABLE "방문기록" ADD COLUMN "${column}" TEXT`);

if (names.includes("체크할점") && !(await run("칸 확인", "SELECT name FROM pragma_table_info('체크할점')")).some((r) => r.name === "직접_표시"))
  await run("칸 더하기", 'ALTER TABLE "체크할점" ADD COLUMN "직접_표시" TEXT');

// 3. 표와 저절로 나누기. "-- @@" 줄에서 끊어서 따로 보내요
for (const part of readFileSync(path.join(here, "db", "태그_표.sql"), "utf8").replace(/\r/g, "").split(/^-- @@$/m)) await run("표 나누기", part.replace(/--.*$/gm, "").trim());

// 4. 이미 태그가 있는 기록도 나눠요 (값은 그대로예요)
await run("있던 기록 나누기", 'UPDATE "방문기록" SET "상태" = "상태" WHERE "상태" IS NOT NULL');

// 5. 확인
const [c] = await run("확인", `SELECT (SELECT count(*) FROM "방문기록") AS "방문기록", (SELECT count(*) FROM "상태") AS "상태", (SELECT count(*) FROM "변화한점") AS "변화한점",
  (SELECT count(*) FROM "체크할점") AS "체크할점", (SELECT count(*) FROM "상담기록") AS "상담기록", (SELECT count(*) FROM "사고기록") AS "사고기록", (SELECT count(*) FROM "긴급") AS "긴급"`);
for (const [name, n] of Object.entries(c)) console.log(`[됨] ${name}: ${n}줄`);
if (c.방문기록 < before) stop(`방문기록이 ${before}줄에서 ${c.방문기록}줄로 줄었어요. 확인해 주세요.`);
console.log("\n준비가 끝났어요. 방문기록에 저장하면 나머지 표는 저절로 채워져요.");
