// DB에 있는 더미 방문 기록에 AI로 태그를 붙여요. 아직 태그가 없는 기록만 해서, 멈췄다가 다시 실행하면 이어서 해요.
//   npm run tag:dummy                         12월 방문 기록 전부
//   npm run tag:dummy -- --개수 5             다섯 건만
//   npm run tag:dummy -- --기록 번호1,번호2    그 기록만
//   뒤에 --저장안함 을 붙이면 DB에 쓰지 않고 결과만 보여 줘요
// 해나님이 적은 식사량, 업무내용_초안, 긴급 칸은 바꾸지 않아요. 메모와 평소, 지난 기록만 AI에 보내요.
import { appendFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import tagsJson from "../config/tags.json" with { type: "json" };
import { compareWithPast } from "../lib/compare.ts";
import { hasDatabase, runSql } from "../lib/d1.ts";
import { findElder } from "../lib/elders.ts";
import { tagMemo } from "../lib/gemini.ts";
import { recentHistory, toRecord, toRow } from "../lib/records.ts";
import type { TagConfig } from "../lib/tags.ts";
import { validate } from "../lib/validate.ts";

const tags = tagsJson as TagConfig;
const option = (name: string) => { const i = process.argv.indexOf(name); return i < 0 ? "" : process.argv[i + 1] ?? ""; };
const START = "2026-12-01", limit = Number(option("--개수")) || Infinity, only = option("--기록").split(",").filter(Boolean);
const dry = process.argv.includes("--저장안함");
const FILL = ["통화_상대", "끼니", "식사량_자세히", "상태", "변화한점", "체크해야할점", "태그_버전"] as const; // 채울 칸
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const stop = (message: string): never => { console.error(`\n[멈춤] ${message}`); process.exit(1); };
if (!hasDatabase()) stop("DB 설정이 없어요.");

type Visit = { 기록번호: string; 사례번호: string; 일자: string; 메모: string; 긴급: string | null; 식사량: string | null };
// 날짜 순서대로 해야 "지난 방문과 비교"가 맞아요
const all = await runSql<Visit>(
  `SELECT "기록번호", "사례번호", "일자", "메모", "긴급", "식사량" FROM "방문기록"
   WHERE "기록번호" LIKE '더미-%' AND "방식" = '방문' AND "일자" >= ?1 AND "상태" IS NULL ORDER BY "일자", "시작시간", "사례번호"`, [START]);
const list = all.filter((v) => !only.length || only.includes(v.기록번호)).slice(0, limit);
const dir = path.resolve(import.meta.dirname, "../../더미데이터/태그결과");
mkdirSync(dir, { recursive: true });
const log = path.join(dir, `${new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" })}_더미_태그${dry ? "_시험" : ""}.jsonl`);
console.log(`태그가 없는 방문 기록 ${all.length}건 중 ${list.length}건을 시작해요.`);

let done = 0, failed = 0, inRow = 0;
const retried = new Set<string>();
for (let n = 0; n < list.length; n++) {
  const v = list[n];
  const began = Date.now();
  try {
    const elder = await findElder(v.사례번호) ?? stop(`${v.사례번호} 어르신이 없어요.`);
    const { history, past } = await recentHistory(elder, v.일자);
    if (!history.length) throw new Error("지난 기록을 읽지 못했어요");
    const raw = await tagMemo(tags, { memo: v.메모, usual: elder.평소, history, visitDate: v.일자, method: "방문" }, {
      key: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL, baseUrl: process.env.GEMINI_BASE_URL, agent: "태깅",
    });
    const checked = validate(raw, v.메모, tags);
    const result = compareWithPast(checked.result, past, "방문", tags);
    const base = { 기록번호: v.기록번호, 사례번호: v.사례번호, 방문일: v.일자, 생활지원사: elder.생활지원사, 태그_버전: tagsJson.버전, 방식: "방문" as const };
    const row = toRow(toRecord(base, v.메모, result, []));
    if (!dry) {
      const set = FILL.map((k, i) => `"${k}" = ?${i + 1}`).join(", ");
      const values = FILL.map((k) => { const x = row[k]; return x !== null && typeof x === "object" ? JSON.stringify(x) : x; });
      await runSql(`UPDATE "방문기록" SET ${set} WHERE "기록번호" = ?${FILL.length + 1} AND "상태" IS NULL`, [...values, v.기록번호] as string[]);
    }
    appendFileSync(log, JSON.stringify({ ...v, 긴급_AI: result.체크해야_할_점.flatMap((c) => c.긴급), 되묻는_긴급: checked.urgentHints, 뺀_것: checked.issues, 식사량_AI: result.식사량.양?.값, 결과: result }) + "\n");
    done++; inRow = 0;
    if (done % 10 === 0 || list.length <= 10) console.log(`${done}/${list.length} ${v.사례번호} ${v.일자}`);
  } catch (e) {
    const again = !retried.has(v.기록번호);
    inRow++;
    if (again) { retried.add(v.기록번호); n--; } else failed++;
    console.log(`[${again ? "다시 해 볼게요" : "건너뜀"}] ${v.사례번호} ${v.일자}: ${e instanceof Error ? e.message : e}`);
    if (inRow >= 5) { console.log("다섯 번 이어서 안 돼서 멈춰요. 한도를 다 썼을 수 있어요. 나중에 다시 실행하면 이어서 해요."); break; }
    await wait(60_000);
  }
  await wait(Math.max(0, 5000 - (Date.now() - began))); // 무료 한도(1분에 몇 번)를 넘지 않게 쉬어요
}
console.log(`끝: 붙인 것 ${done}건, 건너뛴 것 ${failed}건, 남은 것 ${all.length - (dry ? 0 : done)}건\n결과 파일: ${log}`);
