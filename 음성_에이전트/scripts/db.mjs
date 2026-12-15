// Cloudflare에 DB와 표를 만들고 잘 되는지 확인해요.  실행: npm run db
// 필요한 것: .env.local 의 CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN
// 여러 번 실행해도 괜찮아요. 이미 있는 DB와 기록은 그대로 둬요. 열쇠 값은 화면에 보여 주지 않아요.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";

const DB_NAME = "care-record";
const here = path.resolve(import.meta.dirname, "..");
const envFile = path.resolve(process.argv[2] ?? here, ".env.local"); // 팀 사이트에 넣었을 때는 그 폴더를 적어요
const stop = (message) => { console.error(`\n[멈춤] ${message}`); process.exit(1); };

if (!existsSync(envFile)) stop(`${envFile} 파일이 없어요.`);
const text = readFileSync(envFile, "utf8");
const env = parseEnv(text);
const account = env.CLOUDFLARE_ACCOUNT_ID?.trim(), token = env.CLOUDFLARE_API_TOKEN?.trim();
if (!account || !token) stop(".env.local에 CLOUDFLARE_ACCOUNT_ID와 CLOUDFLARE_API_TOKEN을 먼저 넣어 주세요.");
const base = process.env.CLOUDFLARE_API_BASE || "https://api.cloudflare.com/client/v4";

async function call(what, url, init = {}) {
  let res, data;
  try {
    res = await fetch(`${base}/accounts/${encodeURIComponent(account)}/d1/database${url}`, {
      ...init, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, signal: AbortSignal.timeout(60_000),
    });
    data = await res.json();
  } catch {
    stop("Cloudflare에 연결하지 못했어요. 인터넷을 확인해 주세요.");
  }
  if (res.ok && data.success) return data.result;
  const why = (data?.errors ?? []).map((e) => `${e.code} ${e.message}`).join(", ");
  if (res.status === 401 || res.status === 403 || /\b(7003|9109|10000|10001|6003|6111)\b/.test(why))
    stop(`Cloudflare가 열쇠를 받아 주지 않아요 (${why || res.status}).\n  - 토큰 권한이 "Account · D1 · Edit"인지\n  - 계정 ID가 맞는지\n  - 토큰을 끝까지 복사했는지 확인해 주세요.`);
  stop(`${what} 못 했어요 (${why || res.status}).`);
}

// 1. DB 찾기, 없으면 만들기
let id = env.CLOUDFLARE_D1_DATABASE_ID?.trim();
if (id) console.log("[됨] .env.local에 적힌 DB를 써요");
else {
  const found = (await call("DB 목록을 읽지", `?name=${DB_NAME}`)).find((d) => d.name === DB_NAME);
  id = found?.uuid ?? (await call("DB를 만들지", "", { method: "POST", body: JSON.stringify({ name: DB_NAME, primary_location_hint: "apac" }) })).uuid;
  const line = `CLOUDFLARE_D1_DATABASE_ID=${id}`;
  const has = /^CLOUDFLARE_D1_DATABASE_ID=.*$/m;
  writeFileSync(envFile, has.test(text) ? text.replace(has, line) : `${text.replace(/\s*$/, "\n")}${line}\n`);
  console.log(`[됨] DB ${DB_NAME}을(를) ${found ? "찾았어요" : "새로 만들었어요"}`);
}

// 2. 표 만들기
const run = (what, sql) => call(what, `/${encodeURIComponent(id)}/query`, { method: "POST", body: JSON.stringify({ sql }) });
await run("표를 만들지", readFileSync(path.join(here, "db", "방문기록_표.sql"), "utf8").replace(/--.*$/gm, "")); // 설명글(--)은 빼고 보내요

// 3. 확인 (읽기만 해요)
const [{ results }] = await run("표를 확인하지", 'SELECT (SELECT count(*) FROM "방문기록") AS n, (SELECT count(*) FROM "방문태그") AS t');
console.log(`[됨] 방문기록 표 (지금 기록 ${results[0].n}개)\n[됨] 방문태그 표 (지금 태그 ${results[0].t}개)\n\n준비가 끝났어요. 이제 저장하면 DB에 들어가요.`);
