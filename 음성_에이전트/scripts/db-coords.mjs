// 어르신 표에 위도·경도 칸을 더하고, 더미 어르신 CSV의 값으로 채워요 (지도로 보기용).
//   node --no-warnings scripts/db-coords.mjs              달서구_240_통합본 의 어르신_001-240.csv
//   node --no-warnings scripts/db-coords.mjs --폴더 달서구_240_v3
// 여러 번 실행해도 돼요. 값이 같으면 다시 쓰지 않아요.
// CLOUDFLARE_API_BASE 를 주면 그 주소로 보내요 (연습 DB 시험용).
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";

const here = path.resolve(import.meta.dirname, "..");
const stop = (message) => { console.error(`\n[멈춤] ${message}`); process.exit(1); };
const env = { ...parseEnv(readFileSync(path.join(here, ".env.local"), "utf8")), ...process.env };
const base = env.CLOUDFLARE_API_BASE || "https://api.cloudflare.com/client/v4";
const url = `${base}/accounts/${encodeURIComponent(env.CLOUDFLARE_ACCOUNT_ID ?? "")}/d1/database/${encodeURIComponent(env.CLOUDFLARE_D1_DATABASE_ID ?? "")}/query`;
let written = 0;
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
  written += data.result[0]?.meta?.rows_written ?? 0;
  return data.result[0]?.results ?? [];
}

// 1. CSV 읽기. 문제가 있으면 DB를 건드리기 전에 멈춰요
const at = process.argv.indexOf("--폴더"), folderName = at < 0 ? "달서구_240_통합본" : process.argv[at + 1] ?? "";
const file = path.resolve(here, "../더미데이터", folderName, "어르신_001-240.csv");
if (!existsSync(file)) stop(`파일이 없어요: ${file}`);
const [head, ...lines] = readFileSync(file, "utf8").replace(/^﻿/, "").replace(/\r/g, "").split("\n").filter(Boolean);
const cols = head.split(","), [id, lat, lng] = ["사례번호", "위도", "경도"].map((c) => cols.indexOf(c));
if (id < 0 || lat < 0 || lng < 0) stop("CSV에 사례번호·위도·경도 칸이 없어요.");
// 위도·경도 앞 칸에 쉼표가 든 글이 있을 수 있어서, 따옴표를 지켜 나눠요
const split = (line) => { const out = []; let cur = "", q = false; for (const ch of line) { if (ch === '"') q = !q; else if (ch === "," && !q) { out.push(cur); cur = ""; } else cur += ch; } out.push(cur); return out; };
const rows = lines.map(split).map((r) => ({ id: r[id], lat: Number(r[lat]), lng: Number(r[lng]) }));
const bad = rows.filter((r) => !/^E-\d{3}$/.test(r.id) || !(r.lat > 33 && r.lat < 39) || !(r.lng > 124 && r.lng < 132));
if (bad.length) stop(`위도·경도가 이상한 줄이 있어요: ${bad.slice(0, 5).map((r) => r.id).join(", ")}`);
console.log(`[확인] CSV ${path.basename(path.dirname(file))}: 어르신 ${rows.length}명`);

// 2. 칸 더하기 (없을 때만)
const has = (await run("칸 확인", `SELECT name FROM pragma_table_info('어르신')`)).map((r) => r.name);
for (const c of ["위도", "경도"]) if (!has.includes(c)) await run("칸 더하기", `ALTER TABLE "어르신" ADD COLUMN "${c}" REAL`);
console.log("[됨] 위도·경도 칸");

// 3. 채우기. 값이 다른 어르신만 고쳐요
await run("채우기", `UPDATE "어르신" SET "위도" = j.lat, "경도" = j.lng
  FROM (SELECT value ->> '$.id' AS id, value ->> '$.lat' AS lat, value ->> '$.lng' AS lng FROM json_each(?1)) AS j
  WHERE "어르신"."사례번호" = j.id AND ("어르신"."위도" IS NOT j.lat OR "어르신"."경도" IS NOT j.lng)`, [JSON.stringify(rows)]);

const [c] = await run("확인", `SELECT count(*) AS "어르신", count("위도") AS "위도 있음", count("경도") AS "경도 있음",
  min("위도") AS "위도 최소", max("위도") AS "위도 최대", min("경도") AS "경도 최소", max("경도") AS "경도 최대" FROM "어르신"`);
console.log("[확인]", c);
console.log(`[쓴 줄] ${written}줄`);
