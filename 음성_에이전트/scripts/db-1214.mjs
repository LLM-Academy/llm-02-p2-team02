// 2026-12-14 DB 바꾸기를 한 번에 해요. 여러 번 실행해도 이미 된 것은 건너뛰어요.
//   node scripts/db-1214.mjs --태그 <검수한 태그 파일.jsonl> [--덮어쓰기]
//   1. 긴급에 발생·발견 칸 4개, 오늘의목록에 이전순위·AI한줄 칸
//   2. 피드백을 누를 때마다 한 줄로 (표가 비어 있을 때만 다시 만들어요)
//   3. 평소_고친기록 표
//   4. 체크할점에 직접_표시 칸, 태그 나누기 트리거 다시 만들기 (db:tags 와 같은 일)
//   5. 검수한 태그 파일을 방문기록에 넣기 (태그가 아직 없는 기록만. --덮어쓰기 를 주면 같은 기록번호는 덮어써요)
//   6. 연계에 거절이유 칸, 피드백에 알림 칸
// CLOUDFLARE_API_BASE 를 주면 그 주소로 보내요 (연습 DB 시험용).
import { readFileSync } from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";

const here = path.resolve(import.meta.dirname, "..");
const stop = (message) => { console.error(`\n[멈춤] ${message}`); process.exit(1); };
const env = { ...parseEnv(readFileSync(path.join(here, ".env.local"), "utf8")), ...process.env };
const base = env.CLOUDFLARE_API_BASE || "https://api.cloudflare.com/client/v4";
const url = `${base}/accounts/${encodeURIComponent(env.CLOUDFLARE_ACCOUNT_ID ?? "")}/d1/database/${encodeURIComponent(env.CLOUDFLARE_D1_DATABASE_ID ?? "")}/query`;
const option = (name) => { const i = process.argv.indexOf(name); return i < 0 ? "" : process.argv[i + 1] ?? ""; };

async function run(what, sql, params = []) {
  let res, data;
  try {
    res = await fetch(url, {
      method: "POST", body: JSON.stringify({ sql, params }), signal: AbortSignal.timeout(60_000),
      headers: { Authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN}`, "Content-Type": "application/json" },
    });
    data = await res.json();
  } catch {
    stop(`${what}: 연결하지 못했어요.`);
  }
  if (!res.ok || !data.success) stop(`${what}: ${(data?.errors ?? []).map((e) => e.message).join(", ") || res.status}`);
  return data.result[0]?.results ?? [];
}
const columns = async (table) => (await run("칸 확인", `SELECT name FROM pragma_table_info('${table}')`)).map((r) => r.name);
const addColumns = async (table, list) => {
  const has = await columns(table);
  for (const [name, type] of list) if (!has.includes(name)) await run(`${table} 칸 더하기`, `ALTER TABLE "${table}" ADD COLUMN "${name}" ${type}`);
};
const sqlFile = (name) => readFileSync(path.join(here, "db", name), "utf8").replace(/\r/g, "");
const noComments = (sql) => sql.replace(/--.*$/gm, "");

// 태그 파일을 먼저 읽어요. 문제가 있으면 DB를 건드리기 전에 멈춰요
const FILL = ["통화_상대", "끼니", "식사량_자세히", "상태", "변화한점", "체크해야할점", "태그_버전"];
const tagFile = option("--태그");
const overwrite = process.argv.includes("--덮어쓰기");
const tags = tagFile ? readFileSync(tagFile, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line)) : [];
for (const t of tags) if (!t.기록번호 || !t.행 || FILL.some((k) => !(k in t.행))) stop(`태그 파일에 칸이 빠진 줄이 있어요: ${t.기록번호}`);
if (new Set(tags.map((t) => t.기록번호)).size !== tags.length) stop("태그 파일에 같은 기록이 두 번 있어요.");

// 1. 칸 더하기
await addColumns("긴급", [["발생일시", "TEXT"], ["발견일시", "TEXT"], ["발생장소", "TEXT"], ["최초발견자", "TEXT"]]);
await addColumns("오늘의목록", [["이전순위", "INTEGER"], ["AI한줄", `TEXT CHECK ("AI한줄" IS NULL OR json_valid("AI한줄"))`]]);
console.log("[됨] 긴급·오늘의목록 칸");

// 2. 피드백: 예전 모양이고 비어 있을 때만 다시 만들어요
if (!(await columns("피드백")).includes("피드백번호")) {
  const [{ n }] = await run("확인", 'SELECT count(*) AS n FROM "피드백"');
  if (n) stop(`피드백에 ${n}줄이 있어서 다시 만들지 않았어요.`);
  await run("피드백 지우기", 'DROP TABLE "피드백"');
  const all = sqlFile("전체_표.sql");
  const i = all.indexOf('CREATE TABLE IF NOT EXISTS "피드백"'), j = all.indexOf("\n", all.indexOf('CREATE INDEX IF NOT EXISTS "피드백_사례번호"', i));
  await run("피드백 만들기", noComments(all.slice(i, j)));
}
await addColumns("피드백", [["알림", "TEXT"]]);
await addColumns("연계", [["거절이유", "TEXT"]]);
console.log("[됨] 피드백 (알림 칸), 연계 거절이유 칸");

// 3. 평소_고친기록
await run("평소_고친기록 만들기", noComments(sqlFile("평소_고친기록_표.sql")));
console.log("[됨] 평소_고친기록");

// 4. 직접_표시 칸과 트리거 (db-tags.mjs 와 같은 순서)
await addColumns("체크할점", [["직접_표시", "TEXT"]]);
for (const part of sqlFile("태그_표.sql").split(/^-- @@$/m)) await run("표 나누기", part.replace(/--.*$/gm, ""));
const [{ n: before }] = await run("확인", 'SELECT count(*) AS n FROM "방문기록" WHERE "상태" IS NOT NULL');
await run("있던 기록 나누기", 'UPDATE "방문기록" SET "상태" = "상태" WHERE "상태" IS NOT NULL');
console.log(`[됨] 직접_표시 칸, 트리거, 태그가 있던 기록 ${before}건 다시 나누기`);

// 5. 검수한 태그 넣기. 50건씩, 태그가 아직 없는 기록만
let put = 0;
for (let i = 0; i < tags.length; i += 50) {
  const rows = tags.slice(i, i + 50).map((t) => ({ id: t.기록번호, ...t.행 }));
  const set = FILL.map((k) => `"${k}" = j."${k}"`).join(", ");
  const pick = FILL.map((k) => `value ->> '$.${k}' AS "${k}"`).join(", ");
  await run("태그 넣기", `UPDATE "방문기록" SET ${set}
    FROM (SELECT value ->> '$.id' AS id, ${pick} FROM json_each(?1)) AS j
    WHERE "방문기록"."기록번호" = j.id${overwrite ? "" : ' AND "방문기록"."상태" IS NULL'}`, [JSON.stringify(rows)]);
  put += rows.length;
}
if (tags.length) console.log(`[됨] 태그 ${put}건을 보냈어요${overwrite ? " (덮어쓰기)" : ""}`);

// 확인
const [c] = await run("확인", `SELECT (SELECT count(*) FROM "방문기록" WHERE "상태" IS NOT NULL) AS "태그된 기록",
  (SELECT count(*) FROM "방문기록" WHERE "기록번호" LIKE '더미-%' AND "방식" = '방문' AND "일자" >= '2026-12-01' AND "상태" IS NULL) AS "12월 남은 것",
  (SELECT count(*) FROM "상태") AS "상태", (SELECT count(*) FROM "변화한점") AS "변화한점", (SELECT count(*) FROM "체크할점") AS "체크할점",
  (SELECT count(*) FROM "긴급") AS "긴급", (SELECT count(*) FROM "피드백") AS "피드백"`);
console.log("[확인]", c);
