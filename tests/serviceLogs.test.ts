// 업무일지 한 달 표 시험 — 가짜 DB(node:sqlite, 메모리), 지어낸 어르신
// 실행: node --test tests/serviceLogs.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { monthLog, monthRange, updateLog, type LogDeps, type Run } from "../lib/server/serviceLogs.ts";

// node:sqlite 는 Node 22.5부터 있어요. 이 저장소의 @types/node(20)는 아직 몰라서, 타입 검사에 걸리지 않게 모양만 적고 불러요
type SqliteDb = { exec(sql: string): void; prepare(sql: string): { all(...p: unknown[]): unknown[] } };
const SQLITE = "node:sqlite";
const { DatabaseSync } = (await import(SQLITE)) as { DatabaseSync: new (path: string) => SqliteDb };

function fakeDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE "어르신" ("사례번호" TEXT PRIMARY KEY, "담당_생활지원사" TEXT NOT NULL, "담당_전담복지사" TEXT);
    CREATE TABLE "방문기록" ("기록번호" TEXT PRIMARY KEY, "사례번호" TEXT, "일자" TEXT, "방식" TEXT, "서비스명" TEXT, "시작시간" TEXT, "종료시간" TEXT,
      "소요분" INTEGER, "업무내용_초안" TEXT, "안전확인_결과" TEXT, "저장시각" TEXT);
    INSERT INTO "어르신" VALUES ('E-1', 'W-01', 'S-01'), ('E-9', 'W-02', 'S-01'), ('E-7', 'W-03', 'S-02');
    INSERT INTO "방문기록" VALUES
      ('R-11월', 'E-1', '2026-11-30', '전화', '전화 안부확인', '09:00', '09:05', 5, '전화 안부 확인. 11월 줄.', '연결됨', '2026-11-30T00:10:00Z'),
      ('R-방문', 'E-1', '2026-12-04', '방문', '방문 안부확인;지지·격려·공감', '12:05', '12:50', 45, '안부 확인. 식사 조금 함.', '연결됨', '2026-12-04T04:00:00Z'),
      ('R-전화', 'E-1', '2026-12-02', '전화', '전화 안부확인', '09:20', '09:25', 5, '전화 안부 확인. 목소리 작음.', NULL, '2026-12-02T00:30:00Z'),
      ('R-재시도', 'E-1', '2026-12-09', '전화', NULL, NULL, NULL, NULL, '전화 안부 확인 재시도. 받지 않음.', '전화 안 받음', '2026-12-09T02:00:00Z'),
      ('R-시도', 'E-1', '2026-12-09', '전화', NULL, NULL, NULL, NULL, '전화 안부 확인 시도. 받지 않음.', '전화 안 받음', '2026-12-09T01:00:00Z'),
      ('R-오후', 'E-1', '2026-12-09', '방문', '방문 안부확인', '15:00', '15:40', 40, '안부 확인. 낮잠 주무셨다고 하심.', '연결됨', '2026-12-09T07:00:00Z'),
      ('R-메모만', 'E-1', '2026-12-31', '방문', NULL, '', '', NULL, NULL, '연결됨', '2026-12-31T05:00:00Z'),
      ('R-1월', 'E-1', '2027-01-01', '전화', '전화 안부확인', '09:00', '09:05', 5, '전화 안부 확인. 1월 줄.', '연결됨', '2027-01-01T00:10:00Z'),
      ('R-남', 'E-9', '2026-12-03', '방문', '방문 안부확인', '10:00', '10:30', 30, '다른 생활지원사 어르신.', '연결됨', '2026-12-03T02:00:00Z');
  `);
  db.exec(`ALTER TABLE "방문기록" ADD COLUMN "메모" TEXT; UPDATE "방문기록" SET "메모" = '점심은 조금 드셨어요.' WHERE "기록번호" = 'R-방문';`);
  const run: Run = async <Row,>(sql: string, params: (string | number | null)[]) => db.prepare(sql).all(...params) as Row[];
  const deps: LogDeps = { run, workerId: "W-01" };
  return { db, deps };
}

const status = (p: Promise<unknown>) => p.then(() => 200, (e: { status?: number }) => e.status ?? 500);

test("그 달 기록만, 날짜 순으로 나와요 (11월 말일과 1월 첫날은 빠져요)", async () => {
  const { deps } = fakeDb();
  const log = await monthLog(deps, "E-1", "2026-12");
  assert.equal(log.elderId, "E-1");
  assert.equal(log.month, "2026-12");
  assert.deepEqual(log.rows.map((r) => r.id), ["R-전화", "R-방문", "R-오후", "R-시도", "R-재시도", "R-메모만"]);
});

test("서식 제10호 칸이 그대로 나와요 (서비스명은 목록으로)", async () => {
  const { deps } = fakeDb();
  const row = (await monthLog(deps, "E-1", "2026-12")).rows.find((r) => r.id === "R-방문");
  assert.deepEqual(row, { id: "R-방문", date: "2026-12-04", way: "방문", services: ["방문 안부확인", "지지·격려·공감"],
    start: "12:05", end: "12:50", minutes: 45, text: "안부 확인. 식사 조금 함.", memo: "점심은 조금 드셨어요.", missed: false });
});

test("[못 만났어요] 줄도 나와요. 시간이 없으면 그날 맨 뒤, 저장한 순서예요", async () => {
  const { deps } = fakeDb();
  const day = (await monthLog(deps, "E-1", "2026-12")).rows.filter((r) => r.date === "2026-12-09");
  assert.deepEqual(day.map((r) => [r.id, r.missed]), [["R-오후", false], ["R-시도", true], ["R-재시도", true]]);
  assert.deepEqual(day[1], { id: "R-시도", date: "2026-12-09", way: "전화", services: [], start: "", end: "", minutes: null,
    text: "전화 안부 확인 시도. 받지 않음.", memo: "", missed: true });
});

test("안전확인 결과가 비어 있는 예전 기록은 만난 것으로 봐요. 업무내용이 없으면 빈 글이에요", async () => {
  const { deps } = fakeDb();
  const rows = (await monthLog(deps, "E-1", "2026-12")).rows;
  assert.equal(rows.find((r) => r.id === "R-전화")?.missed, false);
  assert.deepEqual(rows.find((r) => r.id === "R-메모만"), { id: "R-메모만", date: "2026-12-31", way: "방문", services: [], start: "", end: "",
    minutes: null, text: "", memo: "", missed: false });
});

test("기록이 없는 달은 빈 표예요", async () => {
  const { deps } = fakeDb();
  assert.deepEqual((await monthLog(deps, "E-1", "2026-10")).rows, []);
});

test("다른 생활지원사의 어르신, 없는 어르신은 404예요", async () => {
  const { deps } = fakeDb();
  assert.equal(await status(monthLog(deps, "E-9", "2026-12")), 404);
  assert.equal(await status(monthLog(deps, "E-없음", "2026-12")), 404);
  assert.equal(await status(monthLog(deps, null, "2026-12")), 404);
  assert.equal(await status(monthLog(deps, "E-1' OR '1'='1", "2026-12")), 404);
});

test("달 모양이 틀리면 400이에요", async () => {
  const { deps } = fakeDb();
  for (const m of [null, "", "2026-13", "2026-1", "2026-12-01", "12월"]) assert.equal(await status(monthLog(deps, "E-1", m)), 400, String(m));
});

test("달의 첫날과 다음 달 첫날 (12월은 해가 넘어가요)", () => {
  assert.deepEqual(monthRange("2026-12"), ["2026-12-01", "2027-01-01"]);
  assert.deepEqual(monthRange("2026-09"), ["2026-09-01", "2026-10-01"]);
});

// ---------- 고쳐 저장하기 ----------
const rowOf = (db: SqliteDb, id: string) => db.prepare(`SELECT "시작시간" AS s, "종료시간" AS e, "소요분" AS m, "업무내용_초안" AS t FROM "방문기록" WHERE "기록번호" = ?`).all(id)[0];

test("업무내용만 고치면 글만 바뀌고 시간은 그대로예요", async () => {
  const { db, deps } = fakeDb();
  const out = await updateLog(deps, "R-방문", { text: "  안부 확인. 점심 반 드심.  " });
  assert.deepEqual(out, { id: "R-방문", start: "12:05", end: "12:50", minutes: 45, text: "안부 확인. 점심 반 드심." });
  assert.deepEqual({ ...(rowOf(db, "R-방문") as object) }, { s: "12:05", e: "12:50", m: 45, t: "안부 확인. 점심 반 드심." });
});

test("시간을 넣으면 소요시간을 다시 계산해요 (하나만 있으면 소요시간은 비워요)", async () => {
  const { db, deps } = fakeDb();
  assert.equal((await updateLog(deps, "R-메모만", { end: "10:32" })).minutes, null);
  const out = await updateLog(deps, "R-메모만", { start: "10:00" });
  assert.deepEqual([out.start, out.end, out.minutes], ["10:00", "10:32", 32]);
  assert.deepEqual({ ...(rowOf(db, "R-메모만") as object) }, { s: "10:00", e: "10:32", m: 32, t: null });
  assert.equal((await updateLog(deps, "R-메모만", { start: "" })).minutes, null); // 지우면 다시 비어요
  assert.equal((rowOf(db, "R-메모만") as { s: unknown }).s, null);
});

test("틀린 값은 400이고 기록이 바뀌지 않아요", async () => {
  const { db, deps } = fakeDb();
  for (const patch of [{ text: "   " }, { text: 3 }, { text: "가".repeat(1001) }, { start: "9:5" }, { end: "25:00" }, { start: 900 }, { end: "12:05" }, { start: "13:00" }, {}])
    assert.equal(await status(updateLog(deps, "R-방문", patch)), 400, JSON.stringify(patch).slice(0, 40));
  assert.deepEqual({ ...(rowOf(db, "R-방문") as object) }, { s: "12:05", e: "12:50", m: 45, t: "안부 확인. 식사 조금 함." });
});

test("다른 생활지원사 어르신의 기록, 없는 기록은 404예요", async () => {
  const { db, deps } = fakeDb();
  for (const id of ["R-남", "R-없음", "", null, "x'; DROP TABLE"]) assert.equal(await status(updateLog(deps, id, { text: "고침" })), 404);
  assert.equal((rowOf(db, "R-남") as { t: string }).t, "다른 생활지원사 어르신.");
});

test("메모 원문도 같이 나와요 (없으면 빈 글)", async () => {
  const { deps } = fakeDb();
  const rows = (await monthLog(deps, "E-1", "2026-12")).rows;
  assert.equal(rows.find((r) => r.id === "R-방문")?.memo, "점심은 조금 드셨어요.");
  assert.equal(rows.find((r) => r.id === "R-전화")?.memo, "");
});

// ---------- 전담복지사 보기 ----------
test("전담복지사는 담당 어르신이면 어느 생활지원사의 기록이든 봐요. 다른 전담복지사의 어르신은 404예요", async () => {
  const { deps } = fakeDb();
  const sw: LogDeps = { run: deps.run, workerId: "S-01", as: "전담복지사" };
  assert.equal((await monthLog(sw, "E-1", "2026-12")).rows.length, 6);
  assert.deepEqual((await monthLog(sw, "E-9", "2026-12")).rows.map((r) => r.id), ["R-남"]);
  assert.equal(await status(monthLog(sw, "E-7", "2026-12")), 404);
});

test("전담복지사는 고쳐 저장할 수 없어요 (403, 기록 그대로)", async () => {
  const { db, deps } = fakeDb();
  const sw: LogDeps = { run: deps.run, workerId: "S-01", as: "전담복지사" };
  assert.equal(await status(updateLog(sw, "R-방문", { text: "고침" })), 403);
  assert.equal((rowOf(db, "R-방문") as { t: string }).t, "안부 확인. 식사 조금 함.");
});
