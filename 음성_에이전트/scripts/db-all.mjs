// 나머지 표를 만들고 지해나님 더미데이터를 넣어요.  실행: npm run db:all  (npm run db 가 먼저 돌아요)
// 더미데이터는 깃허브 브랜치에서 바로 읽어요. main에 합쳐지면:  npm run db:all -- origin/main
// 여러 번 실행해도 괜찮아요. 지우거나 덮어쓰지 않고, 없는 줄만 넣어요. 열쇠 값은 화면에 보여 주지 않아요.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";

const here = path.resolve(import.meta.dirname, "..");
const ref = process.argv[2] ?? "origin/지해나";
const folder = "scenario/더미데이터/달서구";
const bundle = "달서구";
const CHUNK = 200; // 한 번에 보내는 줄 수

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

/** CSV를 읽어요. 따옴표 안의 쉼표와 줄바꿈도 그대로 읽어요. */
function parseCsv(text) {
  const rows = [[]];
  let cell = "", quoted = false;
  const src = text.replace(/^﻿/, "").replace(/\r\n/g, "\n");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (src[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") { rows.at(-1).push(cell); cell = ""; }
    else if (c === "\n") { rows.at(-1).push(cell); cell = ""; rows.push([]); }
    else cell += c;
  }
  rows.at(-1).push(cell);
  const [head, ...body] = rows;
  return body.filter((r) => r.length > 1).map((r, n) => {
    if (r.length !== head.length) stop(`CSV ${n + 2}번째 줄의 칸 수가 달라요 (${r.length} / ${head.length}).`);
    return Object.fromEntries(head.map((h, i) => [h, r[i] === "" ? null : r[i]]));
  });
}

const csv = (name) => {
  try {
    return parseCsv(execFileSync("git", ["show", `${ref}:${folder}/${name}_001-050.csv`], { cwd: here, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }));
  } catch (e) {
    stop(`${ref} 에서 ${name} CSV를 읽지 못했어요. git fetch 를 먼저 해 보세요. (${String(e.message).split("\n")[0]})`);
  }
};

const quote = (name) => `"${name.replaceAll('"', '""')}"`;
async function insert(table, rows, skip = []) {
  const cols = Object.keys(rows[0]).filter((c) => !skip.includes(c));
  const sql = `INSERT INTO ${quote(table)} (${cols.map(quote).join(", ")})
    SELECT ${cols.map((c) => `json_extract(value, '$.${quote(c)}')`).join(", ")} FROM json_each(?1) WHERE true
    ON CONFLICT DO NOTHING`;
  for (let i = 0; i < rows.length; i += CHUNK) await run(`${table}에 넣기`, sql, [JSON.stringify(rows.slice(i, i + CHUNK))]);
}

// 1. CSV를 먼저 다 읽어요. 하나라도 문제가 있으면 DB를 건드리지 않고 멈춰요
const elders = csv("어르신"), survey = csv("선정조사"), plans = csv("제공계획"), visits = csv("방문기록");
const ids = new Set(elders.map((r) => r.사례번호));
for (const [name, rows] of Object.entries({ 선정조사: survey, 제공계획: plans, 방문기록: visits }))
  for (const r of rows) if (!ids.has(r.사례번호)) stop(`${name}에 어르신 표에 없는 사례번호가 있어요: ${r.사례번호}`);

// 같은 줄이 두 번 들어가지 않게 번호를 정해요. "더미-"로 시작하면 더미데이터예요
const count = {};
for (const r of plans) r.계획번호 = `더미-${bundle}-${r.사례번호}-${(count[r.사례번호] = (count[r.사례번호] ?? 0) + 1)}`;
for (const r of visits) r.기록번호 = `더미-${bundle}-${r.사례번호}-${r.일자}-${r.시작시간?.replace(":", "")}`;
if (new Set(visits.map((r) => r.기록번호)).size !== visits.length) stop("방문기록에 같은 어르신·날짜·시작시간이 두 번 있어요.");

// 2. 표와 칸 만들기
await run("표 만들기", readFileSync(path.join(here, "db", "전체_표.sql"), "utf8").replace(/--.*$/gm, ""));
const has = await run("칸 확인", `SELECT name FROM pragma_table_info('방문기록') WHERE name = '안전확인_결과'`);
if (!has.length) await run("칸 더하기", 'ALTER TABLE "방문기록" ADD COLUMN "안전확인_결과" TEXT'); // 만남 / 전화 안 받음 / 방문했는데 안 계심 / 장기부재

// 3. 더미데이터 넣기 (어르신이 먼저 있어야 나머지가 들어가요)
await insert("어르신", elders, ["위도", "경도", "아파트명", "줄거리유형", "줄거리"]);
await insert("선정조사", survey);
await insert("제공계획", plans);
await insert("방문기록", visits);

// 4. 확인: DB 개수가 CSV와 같은지
const want = { 어르신: elders.length, 선정조사: survey.length, 제공계획: plans.length, "방문기록 중 더미": visits.length };
const [got] = await run("확인", `SELECT
  (SELECT count(*) FROM "어르신") AS "어르신", (SELECT count(*) FROM "선정조사") AS "선정조사",
  (SELECT count(*) FROM "제공계획") AS "제공계획",
  (SELECT count(*) FROM "방문기록" WHERE "기록번호" LIKE '더미-%') AS "방문기록 중 더미",
  (SELECT count(*) FROM "방문기록" WHERE "기록번호" NOT LIKE '더미-%') AS "음성기록"`);
for (const [name, n] of Object.entries(want)) console.log(`[${got[name] === n ? "됨" : "다름"}] ${name}: DB ${got[name]} / CSV ${n}`);
console.log(`[됨] 방문기록 중 음성으로 남긴 것: ${got.음성기록}`);
if (Object.entries(want).some(([name, n]) => got[name] !== n)) stop("개수가 달라요. CSV가 바뀌었는지 확인해 주세요.");
