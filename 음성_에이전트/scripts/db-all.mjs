// 나머지 표를 만들어요.  실행: npm run db:all  (db.mjs → 이 파일 → db-dummy.mjs 순서로 돌아요)
// 더미데이터는 db-dummy.mjs가 넣어요. 여러 번 실행해도 이미 있는 표와 기록은 그대로예요.
import { readFileSync } from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";

const here = path.resolve(import.meta.dirname, "..");
const stop = (message) => { console.error(`\n[멈춤] ${message}`); process.exit(1); };
const env = parseEnv(readFileSync(path.join(here, ".env.local"), "utf8"));
const base = process.env.CLOUDFLARE_API_BASE || "https://api.cloudflare.com/client/v4";
const url = `${base}/accounts/${encodeURIComponent(env.CLOUDFLARE_ACCOUNT_ID ?? "")}/d1/database/${encodeURIComponent(env.CLOUDFLARE_D1_DATABASE_ID ?? "")}/query`;

async function run(what, sql, params = []) {
  let res, data;
  try {
    res = await fetch(url, {
      method: "POST", body: JSON.stringify({ sql, params }), signal: AbortSignal.timeout(60_000),
      headers: { Authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN}`, "Content-Type": "application/json" },
    });
    data = await res.json();
  } catch {
    stop(`${what}: Cloudflare에 연결하지 못했어요.`);
  }
  if (!res.ok || !data.success) stop(`${what}: ${(data?.errors ?? []).map((e) => e.message).join(", ") || res.status}`);
  return data.result[0]?.results ?? [];
}

// 표와 칸 만들기
await run("표 만들기", readFileSync(path.join(here, "db", "전체_표.sql"), "utf8").replace(/--.*$/gm, ""));
const has = await run("칸 확인", `SELECT name FROM pragma_table_info('방문기록') WHERE name = '안전확인_결과'`);
if (!has.length) await run("칸 더하기", 'ALTER TABLE "방문기록" ADD COLUMN "안전확인_결과" TEXT'); // 연결됨 / 전화 안 받음 / 방문했는데 안 계심 / 장기부재
console.log("[됨] 나머지 표를 확인했어요");
