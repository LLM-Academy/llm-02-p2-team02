import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { createServer, type IncomingMessage, type Server } from "node:http";
import { readFileSync } from "node:fs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { findElder } from "../lib/elders.ts";
import { isDate, recentHistory, saveRecord, toRecord, toRow, unsavedKeys } from "../lib/records.ts";
import { validate } from "../lib/validate.ts";

const tags = JSON.parse(readFileSync(new URL("../config/tags.json", import.meta.url), "utf8"));
const base = { 기록번호: "11111111-1111-4111-8111-111111111111", 사례번호: "E-001", 방문일: "2026-12-18", 생활지원사: "W-01", 태그_버전: "3판" };
const memo = "죽을 조금 드셨어요. 어제저녁에 넘어지셨대요.";
const { result } = validate({
  식사량: [{ 칸: "양", 값: "소량", 근거: "죽을 조금 드셨어요" }], 업무내용: "안부 확인.",
  체크해야_할_점: [{ 항목: "거동·낙상", 할_일: "낙상 확인", 누가: "전담복지사 보고", 긴급: ["사고(부상·입원)"], 근거: "어제저녁에 넘어지셨대요" }],
}, memo, tags);
const fields = {
  서비스명: { 값: ["방문 안부확인", "말벗"], 출처: "AI" as const }, 시작시간: { 값: "10:00", 출처: "AI" as const }, 종료시간: { 값: "10:50", 출처: "AI" as const },
  소요시간: { 값: "50분", 출처: "계산" as const }, 발생장소: { 값: "댁내", 출처: "AI" as const, 확인필요: true }, 원인: { 값: "", 출처: "" as const },
};

process.env.RECORDS_DIR = mkdtempSync(path.join(tmpdir(), "records-")); // 시험 기록이 진짜 records/ 폴더에 섞이지 않게 해요

// 진짜 Cloudflare D1 대신 답하는 가짜 서버. D1과 같은 SQLite에 진짜 표를 만들어서 시험해요
const { DatabaseSync } = await import("node:sqlite" as string);
const schema = readFileSync(new URL("../db/방문기록_표.sql", import.meta.url), "utf8");
let db = new DatabaseSync(":memory:"), server: Server, calls: { req: IncomingMessage; body: string }[] = [], broken: { status: number; body: unknown } | null = null;
before(async () => {
  server = createServer(async (req, res) => {
    let body = "";
    for await (const c of req) body += c;
    calls.push({ req, body });
    let answer = broken;
    if (!answer) {
      const { sql, params } = JSON.parse(body);
      try {
        answer = { status: 200, body: { success: true, errors: [], result: [{ success: true, results: db.prepare(sql).all(...params) }] } };
      } catch (e) {
        answer = { status: 400, body: { success: false, errors: [{ code: 7500, message: String(e) }], result: [] } };
      }
    }
    res.writeHead(answer.status, { "Content-Type": "application/json" }).end(JSON.stringify(answer.body));
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
});
after(() => server.close());
const connect = () => {
  calls = [];
  broken = null;
  db = new DatabaseSync(":memory:");
  db.exec(schema);
  process.env.CLOUDFLARE_API_BASE = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  process.env.CLOUDFLARE_ACCOUNT_ID = "acc";
  process.env.CLOUDFLARE_D1_DATABASE_ID = "db-1";
  process.env.CLOUDFLARE_API_TOKEN = "secret-token";
};
afterEach(() => { for (const k of Object.keys(process.env)) if (k.startsWith("CLOUDFLARE_") || k === "VERCEL") delete process.env[k]; });
const saved = () => db.prepare('SELECT * FROM "방문기록"').all();

test("DB 한 줄: 태그와 AI가 채운 칸이 방문기록 표의 칸으로 펼쳐진다", () => {
  const row = toRow(toRecord(base, memo, result, [], fields));
  assert.equal(row.사례번호, "E-001");
  assert.equal(row.일자, "2026-12-18");
  assert.equal(row.기록자, "W-01");
  assert.equal(row.방식, "방문");
  assert.equal(row.긴급, "예");
  assert.equal(row.서비스명, "방문 안부확인;말벗");
  assert.equal(row.소요분, 50);
  assert.equal(row.식사량, "소량");
  assert.equal(row.메모, memo);
  assert.equal(row.업무내용_초안, "안부 확인.");
  assert.deepEqual(row.추가칸, { 발생장소: "댁내" });
  assert.deepEqual(row.확인필요, ["발생장소"]);
});

test("DB 한 줄: 말하지 않은 것은 비우고, 전화만 했으면 방식이 전화", () => {
  const quiet = validate({}, "메모", tags).result;
  const row = toRow(toRecord(base, "메모", quiet, [], { 서비스명: { 값: ["전화 안부확인"], 출처: "AI" } }));
  assert.equal(row.방식, "전화");
  for (const k of ["긴급", "시작시간", "소요분", "식사량"] as const) assert.equal(row[k], null, k);
});

test("DB 저장: 방문기록 표에 한 줄이 들어가고, 열쇠는 머리글로만 보낸다", async () => {
  connect();
  assert.equal(await saveRecord(toRecord(base, memo, result, [], fields)), "DB");
  const { req, body } = calls[0];
  assert.equal(req.method, "POST");
  assert.equal(req.url, "/accounts/acc/d1/database/db-1/query");
  assert.equal(req.headers.authorization, "Bearer secret-token");
  assert.ok(!body.includes("secret-token"));
  const [row] = saved();
  assert.equal(saved().length, 1);
  assert.equal(row.기록번호, base.기록번호);
  assert.equal(row.식사량, "소량");
  assert.equal(row.소요분, 50);
  assert.equal(row.시작시간, "10:00");
  assert.equal(JSON.parse(row.상태)["거동·낙상"].값, "언급 없음");
  assert.deepEqual(JSON.parse(row.추가칸), { 발생장소: "댁내" });
});

test("DB 저장: 따옴표나 명령처럼 보이는 메모도 글자 그대로 들어간다", async () => {
  connect();
  const odd = `"약" 드심'); DROP TABLE "방문기록"; -- ?1 $."x" \\n`;
  await saveRecord(toRecord(base, odd, result, [], fields));
  assert.equal(saved()[0].메모, odd);
});

test("DB 저장: 말하지 않은 칸은 빈칸(NULL)으로 들어간다", async () => {
  connect();
  await saveRecord(toRecord(base, "메모", validate({}, "메모", tags).result, []));
  for (const k of ["긴급", "방식", "시작시간", "소요분", "식사량"]) assert.equal(saved()[0][k], null, k);
});

test("방문태그: 저장하면 말한 태그만 한 줄씩 보인다", async () => {
  connect();
  const r = toRecord(base, memo, result, [], fields);
  await saveRecord({ ...r, 상태: { ...r.상태, "거동·낙상": { 값: "주의", 근거: "넘어지셨대요", 낙상: { 값: "넘어짐" } } } });
  const rows = db.prepare('SELECT "대분류", "소분류", "값", "긴급" FROM "방문태그"').all().map((x: object) => Object.values(x).join("|"));
  assert.deepEqual(rows, ["식사량|양|소량|[]", "상태|거동·낙상|주의|[]", "상태|거동·낙상 > 낙상|넘어짐|[]", '체크해야 할 점|거동·낙상|전담복지사 보고|["사고(부상·입원)"]']);
});

test("표 만들기를 다시 실행해도 기록이 남아 있다", async () => {
  connect();
  await saveRecord(toRecord(base, memo, result, [], fields));
  db.exec(schema);
  assert.equal(saved().length, 1);
});

test("DB 저장: 인터넷(Vercel)에서도 DB가 연결돼 있으면 저장된다", async () => {
  connect();
  process.env.VERCEL = "1";
  assert.equal(await saveRecord(toRecord(base, memo, result, [], fields)), "DB");
});

test("DB 저장이 안 되면 저장됐다고 하지 않는다", async () => {
  connect();
  for (const status of [400, 401, 403, 404]) {
    broken = { status, body: { success: false, errors: [{ message: "x" }] } };
    await assert.rejects(saveRecord(toRecord(base, memo, result, [], fields)));
  }
  broken = { status: 200, body: { success: false, errors: [{ message: "x" }], result: [] } };
  await assert.rejects(saveRecord(toRecord(base, memo, result, [], fields)));
  assert.equal(saved().length, 0);
});

test("DB 설정이 일부만 있으면 파일로 조용히 넘어가지 않고 알린다", async () => {
  process.env.CLOUDFLARE_ACCOUNT_ID = "acc";
  await assert.rejects(saveRecord(toRecord(base, memo, result, [], fields)), /CLOUDFLARE_API_TOKEN/);
});

test("지난 기록은 DB에서 그 어르신의 방문일 앞 기록만, 최근 것부터 읽는다", async () => {
  connect();
  const save = (id: string, who: string, day: string, text: string) => saveRecord(toRecord({ ...base, 기록번호: id, 사례번호: who, 방문일: day }, text, result, [], fields));
  await save("1", "E-001", "2026-12-09", "앞앞");
  await save("2", "E-001", "2026-12-10", "앞");
  await save("3", "E-001", "2026-12-15", "같은 날");
  await save("4", "E-002", "2026-12-11", "다른 어르신");
  const history = await recentHistory(findElder("E-001")!, "2026-12-15");
  assert.deepEqual(history.map((h) => h.메모), ["앞앞", "앞"]);
  assert.equal((history[1].태그 as { 식사량: { 양: { 값: string } } }).식사량.양.값, "소량");
});

test("DB에서 지난 기록을 못 읽어도 태그 나누기는 멈추지 않는다", async () => {
  connect();
  broken = { status: 500, body: {} };
  assert.equal((await recentHistory(findElder("E-001")!, "2026-12-15")).length, 2);
});

test("두 번 눌렀거나 다시 시도해도 같은 기록은 한 번만 들어간다", async () => {
  connect();
  const record = toRecord(base, memo, result, [], fields);
  assert.equal(await saveRecord(record), "DB");
  assert.equal(await saveRecord(record), "DB");
  assert.equal(saved().length, 1);
});

test("방문인지 전화인지 말하지 않았으면 방식을 비워 둔다", () => {
  assert.equal(toRow(toRecord(base, memo, result, [])).방식, null);
});

test("DB에 넣을 칸이 없어서 빠지는 내용은 이름을 알려 준다", () => {
  const row = toRow(toRecord(base, memo, result, [], fields));
  assert.deepEqual(unsavedKeys(row, { 사례번호: "id", 메모: "memo", 추가칸: null }).includes("추가칸"), true);
  assert.equal(unsavedKeys(row, { 추가칸: "extra" }).includes("추가칸"), false);
  const empty = toRow(toRecord(base, memo, validate({}, memo, tags).result, []));
  assert.equal(unsavedKeys(empty, { 추가칸: null }).includes("추가칸"), false);
});

test("달력에 없는 날짜는 받지 않는다", () => {
  assert.equal(isDate("2026-02-30"), false);
  assert.equal(isDate("2026-13-01"), false);
  assert.equal(isDate("2028-02-29"), true);
});
