// 더미데이터(달서구 240명)를 DB에 넣어요. 표 구조는 건드리지 않아요. 열쇠 값은 화면에 보여 주지 않아요.
//   npm run db:dummy                 오늘까지의 기록 중 DB에 없는 것만 더해요 (날마다 실행해도 돼요)
//   npm run db:dummy -- --바꾸기      백업한 뒤, 있던 더미 기록을 지우고 새로 넣어요
//   npm run db:dummy -- --백업만      백업 파일만 만들어요
//   뒤에 --까지 2026-12-15 처럼 붙이면 오늘 대신 그 날짜까지의 기록을 넣어요 (미리 넣을 때)
//   뒤에 --폴더 달서구_240_v2 처럼 붙이면 더미데이터 안의 그 폴더를 써요. 안 붙이면 달서구_240_통합본이에요
// 음성으로 남긴 기록은 지우지 않아요. 정답_, 근거_ 파일은 읽지 않아요 (답이 적혀 있어서요).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";

const here = path.resolve(import.meta.dirname, "..");
const range = "001-240", bundle = "달서구", CHUNK = 200;
const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
const replace = process.argv.includes("--바꾸기"), backupOnly = process.argv.includes("--백업만");

const stop = (message) => { console.error(`\n[멈춤] ${message}`); process.exit(1); };
const at = process.argv.indexOf("--폴더"), folderName = at < 0 ? "달서구_240_통합본" : process.argv[at + 1] ?? "";
if (!/^[\w가-힣][\w가-힣-]*$/.test(folderName)) stop("--폴더 뒤에 폴더 이름을 써 주세요. 예: --폴더 달서구_240_v2");
const untilAt = process.argv.indexOf("--까지"), until = untilAt < 0 ? today : process.argv[untilAt + 1] ?? "";
if (!/^\d{4}-\d{2}-\d{2}$/.test(until) || new Date(`${until}T00:00:00Z`).toJSON()?.slice(0, 10) !== until) stop("--까지 뒤에 날짜를 써 주세요. 예: --까지 2026-12-15");
const folder = path.resolve(here, "../더미데이터", folderName);
if (!existsSync(folder)) stop(`더미데이터 폴더가 없어요: ${folder}\n  이재훈 브랜치의 더미데이터 폴더를 받아 주세요. DB에 들어 있는 데이터는 그대로예요.`);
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

/** CSV를 읽어요. 빈칸은 null로 바꿔요. */
function csv(name) {
  const src = readFileSync(path.join(folder, `${name}_${range}.csv`), "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const rows = [[]];
  let cell = "", quoted = false;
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
    if (r.length !== head.length) stop(`${name} ${n + 2}번째 줄의 칸 수가 달라요.`);
    return Object.fromEntries(head.map((h, i) => [h, r[i] === "" ? null : r[i]]));
  });
}

const quote = (name) => `"${name.replaceAll('"', '""')}"`;
async function insert(table, rows, { skip = [], update = null } = {}) {
  const cols = Object.keys(rows[0]).filter((c) => !skip.includes(c));
  const set = update && cols.filter((c) => !update.includes(c)).map((c) => `${quote(c)} = excluded.${quote(c)}`).join(", ");
  const sql = `INSERT INTO ${quote(table)} (${cols.map(quote).join(", ")})
    SELECT ${cols.map((c) => `json_extract(value, '$.${quote(c)}')`).join(", ")} FROM json_each(?1) WHERE true
    ON CONFLICT ${update ? `(${update.map(quote).join(", ")}) DO UPDATE SET ${set}` : "DO NOTHING"}`;
  for (let i = 0; i < rows.length; i += CHUNK) await run(`${table}에 넣기`, sql, [JSON.stringify(rows.slice(i, i + CHUNK))]);
}

// 1. CSV를 다 읽고 확인해요. 문제가 있으면 DB를 건드리지 않고 멈춰요
const elders = csv("어르신"), survey = csv("선정조사"), plans = csv("제공계획");
const visits = [...csv("방문기록"), ...csv("방문기록_기준일이후")].filter((r) => r.일자 <= until);
const ids = new Set(elders.map((r) => r.사례번호));
for (const [name, rows] of Object.entries({ 선정조사: survey, 제공계획: plans, 방문기록: visits }))
  for (const r of rows) if (!ids.has(r.사례번호)) stop(`${name}에 어르신 표에 없는 사례번호가 있어요: ${r.사례번호}`);
const count = {};
for (const r of plans) r.계획번호 = `더미-${bundle}-${r.사례번호}-${(count[r.사례번호] = (count[r.사례번호] ?? 0) + 1)}`;
for (const r of visits) r.기록번호 = `더미-${bundle}-${r.사례번호}-${r.일자}-${r.시작시간?.replace(":", "")}`;
if (new Set(visits.map((r) => r.기록번호)).size !== visits.length) stop("방문기록에 같은 어르신·날짜·시작시간이 두 번 있어요.");
console.log(`[확인] 폴더: ${folderName}`);
console.log(`[확인] 넣을 것: 어르신 ${elders.length}, 선정조사 ${survey.length}, 제공계획 ${plans.length}, 방문기록 ${visits.length} (${until}까지${until === today ? "" : ", --까지"})`);

// 옛 기록을 지운 다음에 넣기가 막히면 안 되니까, DB에 없는 칸이 있는지 먼저 봐요
const SKIP = ["아파트명", "줄거리유형", "줄거리"]; // 위도·경도는 12/14부터 DB에 넣어요
for (const [name, rows] of Object.entries({ 어르신: elders, 선정조사: survey, 제공계획: plans, 방문기록: visits })) {
  if (!rows.length) stop(`${name}에 넣을 것이 하나도 없어요.`);
  const have = new Set((await run("칸 확인", `SELECT name FROM pragma_table_info(?1)`, [name])).map((c) => c.name));
  const extra = Object.keys(rows[0]).filter((c) => !have.has(c) && !(name === "어르신" && SKIP.includes(c)));
  if (extra.length) stop(`${name} CSV에 DB에 없는 칸이 있어요: ${extra.join(", ")}`);
}

const voiceCount = async () => (await run("확인", `SELECT count(*) AS n FROM "방문기록" WHERE "기록번호" NOT LIKE '더미-%'`))[0].n;
const voiceBefore = await voiceCount();

// 2. 백업. 지우기 전에 모든 표를 파일로 남겨요
if (replace || backupOnly) {
  const tables = ["어르신", "선정조사", "제공계획", "방문기록", "상태", "변화한점", "체크할점", "상담기록", "사고기록", "긴급", "오늘의목록", "피드백", "확인요청", "연계"];
  const saved = {};
  for (const t of tables) {
    const [{ n }] = await run("백업", `SELECT count(*) AS n FROM ${quote(t)}`);
    saved[t] = [];
    while (saved[t].length < n) {
      const page = await run("백업", `SELECT * FROM ${quote(t)} ORDER BY rowid LIMIT 500 OFFSET ${saved[t].length}`);
      if (!page.length) stop(`${t}을(를) 다 읽지 못했어요.`);
      saved[t].push(...page);
    }
  }
  const dir = path.resolve(process.env.BACKUP_DIR || path.join(here, "../더미데이터/DB백업"));
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${today}_care-record_${Date.now()}.json`);
  writeFileSync(file, JSON.stringify(saved), { flag: "wx" });
  const back = JSON.parse(readFileSync(file, "utf8"));
  console.log(`[됨] 백업: ${file}\n     ${tables.map((t) => `${t} ${back[t].length}`).join(", ")}`);
  if (backupOnly) process.exit(0);
}

// 3. 옛 더미 지우기. 사람이 손댄 흔적이 있으면 지우지 않고 멈춰요
if (replace) {
  const [c] = await run("확인", `SELECT
    (SELECT count(*) FROM "방문기록" WHERE "기록번호" LIKE '더미-%' AND ("상태" IS NOT NULL OR "변화한점" IS NOT NULL OR "체크해야할점" IS NOT NULL OR "추가칸" IS NOT NULL)) AS "태그가 붙은 더미 기록",
    (SELECT count(*) FROM "긴급" WHERE "기록번호" LIKE '더미-%') AS "더미에서 나온 긴급",
    (SELECT count(*) FROM "오늘의목록" WHERE "기록번호" LIKE '더미-%') AS "더미에서 나온 오늘의목록"`);
  for (const [name, n] of Object.entries(c)) if (n) stop(`${name}이(가) ${n}개 있어요. 지우면 함께 없어져서 멈췄어요.`);
  const extra = (await run("확인", `SELECT "사례번호" FROM "어르신"`)).filter((r) => !ids.has(r.사례번호));
  if (extra.length) stop(`새 데이터에 없는 어르신이 DB에 있어요: ${extra.map((r) => r.사례번호).join(", ")}`);
  for (const r of await run("확인", `SELECT "사례번호", "문항" FROM "선정조사"`))
    if (!survey.some((s) => s.사례번호 === r.사례번호 && s.문항 === r.문항)) stop(`새 데이터에 없는 선정조사가 DB에 있어요: ${r.사례번호} ${r.문항}`);
  await run("옛 방문기록 지우기", `DELETE FROM "방문기록" WHERE "기록번호" LIKE '더미-${bundle}-%'`);
  await run("옛 제공계획 지우기", `DELETE FROM "제공계획" WHERE "계획번호" LIKE '더미-${bundle}-%'`);
  console.log("[됨] 옛 더미 방문기록과 제공계획을 지웠어요");
}

// 4. 넣기. 바꾸기일 때만 어르신과 선정조사를 새 값으로 고쳐요
await insert("어르신", elders, { skip: SKIP, update: replace ? ["사례번호"] : null });
await insert("선정조사", survey, { update: replace ? ["사례번호", "문항"] : null });
await insert("제공계획", plans);
await insert("방문기록", visits);

// 5. 확인
const want = { 어르신: elders.length, 선정조사: survey.length, 제공계획: plans.length, "방문기록 중 더미": visits.length };
const [got] = await run("확인", `SELECT (SELECT count(*) FROM "어르신") AS "어르신", (SELECT count(*) FROM "선정조사") AS "선정조사",
  (SELECT count(*) FROM "제공계획") AS "제공계획", (SELECT count(*) FROM "방문기록" WHERE "기록번호" LIKE '더미-%') AS "방문기록 중 더미"`);
for (const [name, n] of Object.entries(want)) console.log(`[${got[name] === n ? "됨" : "다름"}] ${name}: DB ${got[name]} / CSV ${n}`);
const voiceAfter = await voiceCount();
console.log(`[확인] 음성으로 남긴 기록: ${voiceBefore} → ${voiceAfter}`);
if (Object.entries(want).some(([name, n]) => got[name] !== n)) stop("개수가 달라요.");
