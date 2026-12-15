// 생활지원사 화면의 확인 요청 시험 (보기 · 답하기) — 가짜 DB(node:sqlite, 메모리), 지어낸 어르신
// 실행: node --test tests/caregiverRequests.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { answerRequest, openRequests, type ReqDeps, type Run } from "../lib/server/caregiverRequests.ts";
import { UserError } from "../lib/errors.ts";

// node:sqlite 는 Node 22.5부터 있어요. 이 저장소의 @types/node(20)는 아직 몰라서, 타입 검사(next build)에 걸리지 않게 모양만 적고 불러요
type SqliteDb = { exec(sql: string): void; prepare(sql: string): { all(...p: unknown[]): unknown[]; get(...p: unknown[]): unknown } };
const SQLITE = "node:sqlite";
const { DatabaseSync } = (await import(SQLITE)) as { DatabaseSync: new (path: string) => SqliteDb };

const NOW = "2026-12-14T05:00:00.000Z";
const NOTES = ["연락 안 됨", "퇴원 후 상황"]; // lib/server/sw.ts NOTE_TOPICS

/** 표 모양은 재훈 님 음성_에이전트/db/전체_표.sql 과 같아요 (어르신은 쓰는 칸만) */
function fakeDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE "어르신" ("사례번호" TEXT NOT NULL PRIMARY KEY, "담당_생활지원사" TEXT NOT NULL, "담당_전담복지사" TEXT, "가명" TEXT NOT NULL);
    CREATE TABLE "확인요청" (
      "요청번호" TEXT NOT NULL PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      "사례번호" TEXT NOT NULL REFERENCES "어르신" ("사례번호"),
      "주제" TEXT NOT NULL,
      "메모" TEXT,
      "요청시각" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      "상태" TEXT NOT NULL DEFAULT '열림' CHECK ("상태" IN ('열림', '닫힘')),
      "답변" TEXT,
      "답변시각" TEXT
    );
    CREATE UNIQUE INDEX "확인요청_하나만" ON "확인요청" ("사례번호", "주제") WHERE "상태" = '열림';
    INSERT INTO "어르신" VALUES ('E-1', 'W-01', 'S-01', '가나다'), ('E-2', 'W-01', 'S-01', '라마바'), ('E-9', 'W-02', 'S-01', '사아자');
    INSERT INTO "확인요청" ("사례번호", "주제", "메모", "요청시각") VALUES
      ('E-1', '식사량', '이유를 여쭤봐 주세요', '2026-12-13T16:30:00.000Z'),  -- 한국 시각 12/14 01:30
      ('E-2', '기분·정서', NULL, '2026-12-12T02:00:00.000Z'),
      ('E-9', '식사량', '다른 생활지원사 어르신', '2026-12-12T03:00:00.000Z');
    INSERT INTO "확인요청" ("사례번호", "주제", "메모", "요청시각", "상태", "답변", "답변시각") VALUES
      ('E-1', '통증·질병', '이미 답한 요청', '2026-12-10T01:00:00.000Z', '닫힘', '병원 다녀오심', '2026-12-10T05:00:00.000Z'),
      ('E-2', '연락 안 됨', '전담복지사 기록 (요청 아님)', '2026-12-11T01:00:00.000Z', '닫힘', '이웃', '2026-12-11T01:00:00.000Z');
  `);
  const run: Run = async <Row,>(sql: string, params: (string | number | null)[]) => db.prepare(sql).all(...params) as Row[];
  const deps: ReqDeps = { run, workerId: "W-01", now: () => NOW, notes: NOTES };
  return { db, deps };
}
const status = (e: unknown) => (e instanceof UserError ? e.status : -1);

test("보기: 맡은 어르신의 열린 요청만, 먼저 온 것부터, 화면 모양(CheckRequest)으로", async () => {
  const { deps } = fakeDb();
  assert.deepEqual(await openRequests(deps), [
    { elderId: "E-2", topic: "기분·정서", note: "", date: "12/12" },
    { elderId: "E-1", topic: "식사량", note: "이유를 여쭤봐 주세요", date: "12/14" }, // 세계 표준시 12/13 → 한국 12/14
  ]);
});

test("보기: 전담복지사 기록 주제는 열려 있어도 빼요", async () => {
  const { db, deps } = fakeDb();
  db.exec(`INSERT INTO "확인요청" ("사례번호", "주제") VALUES ('E-1', '퇴원 후 상황')`);
  assert.deepEqual((await openRequests(deps)).map((r) => r.topic), ["기분·정서", "식사량"]);
});

test("답하기: 답·시각을 넣고 닫아요, 남은 요청을 돌려주고, 같은 주제로 새 요청을 다시 받을 수 있어요", async () => {
  const { db, deps } = fakeDb();
  const left = await answerRequest(deps, { elderId: "E-1", topic: "식사량", text: "  입맛이 없으심, 틀니 불편  " });
  assert.deepEqual(left.map((r) => r.elderId), ["E-2"]);
  const row = db.prepare(`SELECT "상태", "답변", "답변시각" FROM "확인요청" WHERE "사례번호" = 'E-1' AND "주제" = '식사량'`).get();
  assert.deepEqual({ ...(row as object) }, { 상태: "닫힘", 답변: "입맛이 없으심, 틀니 불편", 답변시각: NOW });
  // 전담복지사가 같은 주제로 다시 물어볼 수 있어요 (열린 요청 하나만 규칙)
  db.exec(`INSERT INTO "확인요청" ("사례번호", "주제") VALUES ('E-1', '식사량')`);
  assert.equal((await openRequests(deps)).length, 2);
});

test("답하기: 두 번 답하면 409, 아무것도 바뀌지 않아요", async () => {
  const { db, deps } = fakeDb();
  await answerRequest(deps, { elderId: "E-2", topic: "기분·정서", text: "괜찮아지심" });
  await assert.rejects(answerRequest(deps, { elderId: "E-2", topic: "기분·정서", text: "다른 답" }), (e) => status(e) === 409);
  assert.equal((db.prepare(`SELECT "답변" FROM "확인요청" WHERE "사례번호" = 'E-2' AND "주제" = '기분·정서'`).get() as { 답변: string }).답변, "괜찮아지심");
});

test("답하기: 다른 생활지원사 어르신은 404, 요청은 그대로 열려 있어요", async () => {
  const { db, deps } = fakeDb();
  await assert.rejects(answerRequest(deps, { elderId: "E-9", topic: "식사량", text: "답" }), (e) => status(e) === 404);
  await assert.rejects(answerRequest(deps, { elderId: "없는-분", topic: "식사량", text: "답" }), (e) => status(e) === 404);
  assert.equal((db.prepare(`SELECT "상태" FROM "확인요청" WHERE "사례번호" = 'E-9'`).get() as { 상태: string }).상태, "열림");
});

test("답하기: 빈 답·너무 긴 답·기록 주제는 400", async () => {
  const { deps } = fakeDb();
  for (const body of [
    { elderId: "E-1", topic: "식사량", text: "   " },
    { elderId: "E-1", topic: "식사량" },
    { elderId: "E-1", topic: "식사량", text: "가".repeat(301) },
    { elderId: "E-2", topic: "연락 안 됨", text: "답" },
    { elderId: "E-1", text: "답" },
  ]) await assert.rejects(answerRequest(deps, body), (e) => status(e) === 400, JSON.stringify(body));
  assert.equal((await openRequests(deps)).length, 2); // 아무것도 닫히지 않았어요
});
