// 바뀐더미_비교.py 가 만든 DB고칠것.json 을 DB(Cloudflare D1)에 반영해요. 바뀐 줄만 고쳐요. 다른 기록과 태그는 그대로예요.
//   node --env-file=음성_에이전트/.env.local 더미데이터/바뀐더미_DB반영.mjs 더미데이터/바뀐더미_비교결과/<폴더>          미리보기 (DB에 안 써요)
//   node --env-file=음성_에이전트/.env.local 더미데이터/바뀐더미_DB반영.mjs 더미데이터/바뀐더미_비교결과/<폴더> --쓰기  진짜 반영
// - 열쇠는 --env-file 로만 받아요. .env.local 을 직접 열지 않아요.
// - DB 값이 통합본(전 값)과 다르면 그 줄은 건너뛰고 알려 줘요 (누가 이미 고쳤을 수 있어서요).
// - 메모가 바뀐 기록은 AI 태그 칸을 비워요 (태그 표도 DB가 저절로 지워요). 처리 전 자동 긴급도 지워요.
//   그다음 음성_에이전트 에서 npm run tag:dummy 로 태그 없는 기록만 다시 붙여요.
// - 새 어르신은 어르신 → 선정조사 → 제공계획 → 방문기록 순서로 넣어요 (이미 있으면 그대로).
// - 없어진 기록은 미리보기에서 딸린 줄(태그 표, 긴급, 오늘의목록)을 보여 줘요. --쓰기 --기록지우기 를 둘 다 붙여야 지워요.
//   오늘의목록이 가리키거나 사람이 처리한 긴급이 붙은 기록은 지우지 않고 멈춰서 알려 줘요.
import { readFileSync } from "node:fs";
import path from "node:path";

const stop = (m) => { console.error(`\n[멈춤] ${m}`); process.exit(1); };
const dir = process.argv[2];
if (!dir || dir.startsWith("--")) stop("비교 결과 폴더를 알려 주세요.");
const write = process.argv.includes("--쓰기"), erase = process.argv.includes("--기록지우기");
const plan = JSON.parse(readFileSync(path.join(dir, "DB고칠것.json"), "utf8"));
if (plan.기준의심 && !process.argv.includes("--그래도")) stop("비교 결과의 기록이 30% 넘게 달라요. 기준 판이 틀렸을 수 있어요. 비교결과.md 의 '먼저 볼 것'을 보세요.");
const { CLOUDFLARE_ACCOUNT_ID: acc, CLOUDFLARE_D1_DATABASE_ID: db, CLOUDFLARE_API_TOKEN: token } = process.env;
if (!acc || !db || !token) stop("열쇠가 없어요. node --env-file=음성_에이전트/.env.local 로 실행해 주세요.");
const url = `${process.env.CLOUDFLARE_API_BASE || "https://api.cloudflare.com/client/v4"}/accounts/${encodeURIComponent(acc)}/d1/database/${encodeURIComponent(db)}/query`;
const BUNDLE = "달서구";
const TAG = ["통화_상대", "끼니", "식사량_자세히", "상태", "변화한점", "체크해야할점", "태그_버전"]; // tag-dummy.ts 가 채우는 칸
const q = (n) => `"${n.replaceAll('"', '""')}"`;

async function run(what, sql, params = []) {
  let res, data;
  try {
    res = await fetch(url, { method: "POST", body: JSON.stringify({ sql, params }), signal: AbortSignal.timeout(60_000),
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } });
    data = await res.json();
  } catch { stop(`${what}: Cloudflare에 연결하지 못했어요.`); }
  if (!res.ok || !data.success) stop(`${what}: ${(data?.errors ?? []).map((e) => e.message).join(", ") || res.status}`);
  return data.result[0]?.results ?? [];
}
const cols = async (t) => new Set((await run("칸 확인", "SELECT name FROM pragma_table_info(?1)", [t])).map((c) => c.name));
const same = (a, b) => (a ?? "") === (b ?? "");

const todo = [], skipped = [], notes = [];
let rowsWritten = 0;
const add = (what, sql, params, n = 1) => { todo.push({ what, sql, params }); rowsWritten += n; };

const insertRows = (table, rows, have) => {
  const ks = Object.keys(rows[0]).filter((k) => have.has(k));
  const objs = rows.map((r) => Object.fromEntries(ks.map((k) => [k, r[k] === "" ? null : r[k] ?? null])));
  return [`INSERT INTO ${q(table)} (${ks.map(q).join(", ")}) SELECT ${ks.map((k) => `json_extract(value, '$.${q(k)}')`).join(", ")} FROM json_each(?1) WHERE true ON CONFLICT DO NOTHING`, [JSON.stringify(objs)]];
};

// 0. 새 어르신 (다른 표가 사례번호로 가리켜서 맨 먼저 넣어요)
const eCols = await cols("어르신");
const newElders = [];
for (const r of plan.어르신_더함 ?? []) if (!(await run("어르신 확인", `SELECT 1 FROM "어르신" WHERE "사례번호" = ?1`, [r.사례번호])).length) newElders.push(r); else notes.push(`새 어르신 ${r.사례번호}: 이미 DB에 있어요`);
if (newElders.length) {
  const [sql, params] = insertRows("어르신", newElders, eCols);
  add(`새 어르신 ${newElders.map((r) => r.사례번호).join(", ")}`, sql, params, newElders.length);
}

// 1. 어르신
for (const x of plan.어르신) {
  const c = Object.keys(x.새).filter((k) => eCols.has(k));
  if (!c.length) continue;
  const [now] = await run("어르신 읽기", `SELECT ${c.map(q).join(", ")} FROM "어르신" WHERE "사례번호" = ?1`, [x.사례번호]);
  if (!now) { skipped.push(`어르신 ${x.사례번호}: DB에 없어요`); continue; }
  if (c.every((k) => same(String(now[k] ?? ""), x.새[k]))) { notes.push(`어르신 ${x.사례번호}: 이미 새 값이에요`); continue; }
  const bad = c.filter((k) => !same(String(now[k] ?? ""), x.전[k]));
  if (bad.length) { skipped.push(`어르신 ${x.사례번호}: DB 값이 통합본과 달라요 (${bad.join(", ")})`); continue; }
  add(`어르신 ${x.사례번호}`, `UPDATE "어르신" SET ${c.map((k, i) => `${q(k)} = ?${i + 2}`).join(", ")} WHERE "사례번호" = ?1`, [x.사례번호, ...c.map((k) => x.새[k] || null)]);
}

// 2. 선정조사
for (const x of plan.선정조사) {
  const c = Object.keys(x.새);
  const [now] = await run("선정조사 읽기", `SELECT ${c.map(q).join(", ")} FROM "선정조사" WHERE "사례번호" = ?1 AND "문항" = ?2`, [x.사례번호, x.문항]);
  if (now && c.every((k) => same(String(now[k] ?? ""), x.새[k]))) continue;
  if (!now || c.some((k) => !same(String(now[k] ?? ""), x.전[k]))) { skipped.push(`선정조사 ${x.사례번호} ${x.문항}: DB 값이 통합본과 달라요`); continue; }
  add(`선정조사 ${x.사례번호} ${x.문항}`, `UPDATE "선정조사" SET ${c.map((k, i) => `${q(k)} = ?${i + 3}`).join(", ")} WHERE "사례번호" = ?1 AND "문항" = ?2`, [x.사례번호, x.문항, ...c.map((k) => x.새[k] || null)]);
}

if (plan.선정조사_더함?.length) {
  const [sql, params] = insertRows("선정조사", plan.선정조사_더함, await cols("선정조사"));
  add(`선정조사 새로 ${plan.선정조사_더함.length}문항`, sql, params, plan.선정조사_더함.length);
}

// 3. 제공계획 (칸만 바뀜 → 고침, 줄 수가 바뀜 → 그 어르신 계획을 통째로 갈아 끼움)
const pCols = await cols("제공계획");
for (const x of plan.제공계획) {
  if (x.통째로) {
    const rows = x.통째로.map((r, i) => Object.fromEntries([["계획번호", `더미-${BUNDLE}-${x.사례번호}-${i + 1}`], ...Object.entries(r).filter(([k]) => pCols.has(k)).map(([k, v]) => [k, v || null])]));
    const ks = Object.keys(rows[0]);
    const have = new Map((await run("제공계획 읽기", `SELECT * FROM "제공계획" WHERE "계획번호" LIKE ?1`, [`더미-${BUNDLE}-${x.사례번호}-%`])).map((r) => [r.계획번호, r]));
    if (have.size === rows.length && rows.every((r) => have.has(r.계획번호) && ks.every((k) => same(String(have.get(r.계획번호)[k] ?? ""), r[k] ?? "")))) { notes.push(`제공계획 ${x.사례번호}: 이미 새 값이에요`); continue; }
    add(`제공계획 ${x.사례번호} 지우기`, `DELETE FROM "제공계획" WHERE "계획번호" LIKE ?1`, [`더미-${BUNDLE}-${x.사례번호}-%`], x.줄수.통합본);
    add(`제공계획 ${x.사례번호} 넣기 ${rows.length}줄`, `INSERT INTO "제공계획" (${ks.map(q).join(", ")}) SELECT ${ks.map((k) => `json_extract(value, '$.${q(k)}')`).join(", ")} FROM json_each(?1)`, [JSON.stringify(rows)], rows.length);
    continue;
  }
  const c = Object.keys(x.새).filter((k) => pCols.has(k));
  const [now] = await run("제공계획 읽기", `SELECT ${c.map(q).join(", ")} FROM "제공계획" WHERE "계획번호" = ?1`, [x.계획번호]);
  if (now && c.every((k) => same(String(now[k] ?? ""), x.새[k]))) continue;
  if (!now || c.some((k) => !same(String(now[k] ?? ""), x.전[k]))) { skipped.push(`제공계획 ${x.계획번호}: DB 값이 통합본과 달라요`); continue; }
  add(`제공계획 ${x.계획번호}`, `UPDATE "제공계획" SET ${c.map((k, i) => `${q(k)} = ?${i + 2}`).join(", ")} WHERE "계획번호" = ?1`, [x.계획번호, ...c.map((k) => x.새[k] || null)]);
}

// 4. 방문기록 고침 (DB에 이미 있는 것만. 뒤 날짜는 db:dummy 가 나중에 넣어요)
const vCols = await cols("방문기록");
let retag = 0;
for (const x of plan.방문기록_고침.filter((x) => x.DB에_있음)) {
  const c = Object.keys(x.새).filter((k) => vCols.has(k));
  if (!c.length) continue;
  const [now] = await run("방문기록 읽기", `SELECT ${[...c, "상태"].map(q).join(", ")} FROM "방문기록" WHERE "기록번호" = ?1`, [x.기록번호]);
  if (!now) { skipped.push(`방문기록 ${x.기록번호}: DB에 없어요`); continue; }
  if (c.every((k) => same(String(now[k] ?? ""), x.새[k]))) { notes.push(`방문기록 ${x.기록번호}: 이미 새 값이에요`); continue; }
  if (c.some((k) => !same(String(now[k] ?? ""), x.전[k]))) { skipped.push(`방문기록 ${x.기록번호}: DB 값이 통합본과 달라요`); continue; }
  const set = c.map((k, i) => `${q(k)} = ?${i + 2}`);
  const params = [x.기록번호, ...c.map((k) => x.새[k] || null)];
  if (x.메모바뀜) {
    const emg = await run("긴급 확인", `SELECT "처리결과", "등록자", "신고자", "서식13호_확인" FROM "긴급" WHERE "기록번호" = ?1`, [x.기록번호]);
    if (emg.some((e) => e.처리결과 || e.등록자 || e.신고자 || e.서식13호_확인)) { skipped.push(`방문기록 ${x.기록번호}: 사람이 처리한 긴급이 붙어 있어요. 직접 봐 주세요`); continue; }
    const [{ n: lists }] = await run("오늘의목록 확인", `SELECT count(*) AS n FROM "오늘의목록" WHERE "기록번호" = ?1`, [x.기록번호]);
    if (lists) notes.push(`방문기록 ${x.기록번호}: 오늘의목록 ${lists}줄이 이 기록을 가리켜요 (옛 메모로 만든 이유일 수 있어요)`);
    for (const t of TAG) if (vCols.has(t) && !c.includes(t)) set.push(`${q(t)} = NULL`);
    if (emg.length) add(`긴급 ${x.기록번호} 지우기`, `DELETE FROM "긴급" WHERE "기록번호" = ?1 AND "처리결과" IS NULL AND "등록자" IS NULL`, [x.기록번호], emg.length);
    if (now.상태 != null) retag++;
  }
  add(`방문기록 ${x.기록번호}${x.메모바뀜 ? " (메모, 태그 비움)" : ""}`, `UPDATE "방문기록" SET ${set.join(", ")} WHERE "기록번호" = ?1`, params, x.메모바뀜 ? 6 : 1);
}

// 5. 새로 생긴 기록 (오늘까지 날짜만. 이미 있으면 그대로)
for (const x of plan.방문기록_더함.filter((x) => x.지금_DB에_넣을때)) {
  const row = Object.fromEntries([["기록번호", x.기록번호], ...Object.entries(x.줄).filter(([k]) => vCols.has(k) && k !== "기록번호").map(([k, v]) => [k, v || null])]);
  const ks = Object.keys(row);
  add(`방문기록 ${x.기록번호} 더함`, `INSERT INTO "방문기록" (${ks.map(q).join(", ")}) VALUES (${ks.map((_, i) => `?${i + 1}`).join(", ")}) ON CONFLICT DO NOTHING`, ks.map((k) => row[k]));
}
// 6. 없어진 기록: 딸린 줄을 먼저 세어 보여 줘요
const gone = [];
for (const x of plan.방문기록_없어짐.filter((x) => x.DB에_있음)) {
  const [d] = await run("딸린 줄 확인", `SELECT
    (SELECT count(*) FROM "방문기록" WHERE "기록번호" = ?1) AS "기록",
    (SELECT count(*) FROM "상태" WHERE "기록번호" = ?1) + (SELECT count(*) FROM "변화한점" WHERE "기록번호" = ?1) + (SELECT count(*) FROM "체크할점" WHERE "기록번호" = ?1)
      + (SELECT count(*) FROM "상담기록" WHERE "기록번호" = ?1) + (SELECT count(*) FROM "사고기록" WHERE "기록번호" = ?1) AS "태그줄",
    (SELECT count(*) FROM "긴급" WHERE "기록번호" = ?1) AS "긴급",
    (SELECT count(*) FROM "긴급" WHERE "기록번호" = ?1 AND ("처리결과" IS NOT NULL OR "등록자" IS NOT NULL OR "신고자" IS NOT NULL OR "서식13호_확인" = 1)) AS "처리된긴급",
    (SELECT count(*) FROM "오늘의목록" WHERE "기록번호" = ?1) AS "오늘의목록"`, [x.기록번호]);
  if (!d.기록) { notes.push(`지울 기록 ${x.기록번호}: DB에 이미 없어요`); continue; }
  const line = `지울 기록 ${x.기록번호}: 태그 줄 ${d.태그줄}, 긴급 ${d.긴급}(처리됨 ${d.처리된긴급}), 오늘의목록 ${d.오늘의목록}`;
  gone.push(line);
  if (d.오늘의목록 || d.처리된긴급) { skipped.push(`${line} → 오늘의목록이나 처리된 긴급이 가리켜서 지우지 않아요. 직접 봐 주세요`); continue; }
  if (!erase) continue;
  if (d.긴급) add(`긴급 ${x.기록번호} 지우기`, `DELETE FROM "긴급" WHERE "기록번호" = ?1`, [x.기록번호], d.긴급);
  for (const t of ["상태", "변화한점", "체크할점", "상담기록", "사고기록"]) if (d.태그줄) add(`${t} ${x.기록번호} 지우기`, `DELETE FROM ${q(t)} WHERE "기록번호" = ?1`, [x.기록번호], 0);
  add(`방문기록 ${x.기록번호} 지우기`, `DELETE FROM "방문기록" WHERE "기록번호" = ?1 AND "기록번호" LIKE '더미-%'`, [x.기록번호], 1 + d.태그줄);
}

// 7. 보여 주고, --쓰기 일 때만 써요
console.log(`[미리보기] 고칠 것 ${todo.length}건, DB에 쓰는 줄 대략 ${rowsWritten}줄 (태그 표 지우기 포함, 하루 한도 100,000줄)`);
console.log(`  지금 붙은 태그를 비우는 기록 ${retag}건 → 반영 뒤 npm run tag:dummy 로 다시 붙여요`);
for (const t of todo.slice(0, 40)) console.log("  - " + t.what);
if (todo.length > 40) console.log(`  … 외 ${todo.length - 40}건`);
if (gone.length) console.log(`  지울 기록 ${gone.length}건${erase ? "" : " (--기록지우기 를 안 붙여서 이번엔 안 지워요)"}:`);
for (const g of gone) console.log("    · " + g);
for (const s of skipped) console.log("  [건너뜀] " + s);
for (const n of notes) console.log("  [참고] " + n);
if (!write) { console.log("\nDB에는 아직 안 썼어요. 괜찮으면 뒤에 --쓰기 를 붙여 다시 실행해요."); process.exit(0); }
let done = 0;
for (const t of todo) { await run(t.what, t.sql, t.params); done++; }
console.log(`\n[됨] ${done}건 반영했어요.`);
