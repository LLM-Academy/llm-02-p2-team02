// 방문 전 알림 시험 — 가짜 DB(node:sqlite, 메모리), 지어낸 어르신
// 실행: node --test tests/caregiverTodos.test.ts
// "남은할일" 보기는 재훈 님 음성_에이전트/db/태그_표.sql 과 똑같이 만들어요 (표는 쓰는 칸만)
import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeMissed, openTodos, type Run, type TodoDeps } from "../lib/server/caregiverTodos.ts";

// node:sqlite 는 Node 22.5부터 있어요. 이 저장소의 @types/node(20)는 아직 몰라서, 타입 검사에 걸리지 않게 모양만 적고 불러요
type SqliteDb = { exec(sql: string): void; prepare(sql: string): { all(...p: unknown[]): unknown[] } };
const SQLITE = "node:sqlite";
const { DatabaseSync } = (await import(SQLITE)) as { DatabaseSync: new (path: string) => SqliteDb };

function fakeDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE "어르신" ("사례번호" TEXT PRIMARY KEY, "담당_생활지원사" TEXT NOT NULL);
    CREATE TABLE "방문기록" ("기록번호" TEXT PRIMARY KEY, "사례번호" TEXT, "일자" TEXT, "저장시각" TEXT, "방식" TEXT, "안전확인_결과" TEXT, "식사량" TEXT, "끼니" TEXT);
    CREATE TABLE "상태" ("기록번호" TEXT, "사례번호" TEXT, "일자" TEXT, "소분류" TEXT, "값" TEXT);
    CREATE TABLE "체크할점" ("기록번호" TEXT, "순서" INTEGER, "사례번호" TEXT, "일자" TEXT, "항목" TEXT, "할_일" TEXT, "누가" TEXT);
    CREATE VIEW "남은할일" AS
    SELECT c.* FROM "체크할점" c JOIN "방문기록" r ON r."기록번호" = c."기록번호"
    WHERE NOT EXISTS (
      SELECT 1 FROM "방문기록" n
      WHERE n."사례번호" = c."사례번호" AND (n."일자", n."저장시각") > (r."일자", r."저장시각")
        AND CASE c."항목"
          WHEN '기타' THEN n."방식" = '방문' AND COALESCE(n."안전확인_결과", '연결됨') = '연결됨'
          WHEN '식사량' THEN n."식사량" IS NOT NULL OR n."끼니" IS NOT NULL
          ELSE EXISTS (SELECT 1 FROM "상태" s WHERE s."기록번호" = n."기록번호" AND s."소분류" = c."항목" AND s."값" <> '언급 없음')
        END
    );
    INSERT INTO "어르신" VALUES ('E-1', 'W-01'), ('E-2', 'W-01'), ('E-9', 'W-02');
    INSERT INTO "방문기록" VALUES
      ('R1', 'E-1', '2026-12-14', '2026-12-14T01:00:00Z', '방문', NULL, NULL, NULL),
      ('R2', 'E-1', '2026-12-15', '2026-12-15T01:00:00Z', '전화', NULL, NULL, NULL),
      ('R3', 'E-2', '2026-12-10', '2026-12-10T01:00:00Z', '방문', NULL, '보통', NULL),
      ('R9', 'E-9', '2026-12-14', '2026-12-14T01:00:00Z', '방문', NULL, NULL, NULL);
    INSERT INTO "체크할점" VALUES
      ('R1', 1, 'E-1', '2026-12-14', '식사기능·치아', '틀니 상태 확인', '다음 방문 확인'),
      ('R1', 2, 'E-1', '2026-12-14', '통증·질병', '무릎 통증 병원 다녀오셨는지', '전담복지사 보고'),
      ('R1', 3, 'E-1', '2026-12-14', NULL, '  ', '다음 방문 확인'),
      ('R2', 1, 'E-1', '2026-12-15', '식사기능·치아', '틀니 상태 · 이번에 확인 안 됨', '다음 방문 확인'),
      ('R3', 1, 'E-2', '2026-12-10', '기타', '보일러 고쳤는지 보기', '다음 방문 확인'),
      ('R3', 2, 'E-2', '2026-12-10', '기분·정서', '기분 · 이번에 확인 안 됨', '다음 방문 확인'),
      ('R9', 1, 'E-9', '2026-12-14', '식사량', '다른 생활지원사 어르신', '다음 방문 확인');
  `);
  const run: Run = async <Row,>(sql: string, params: (string | number | null)[]) => db.prepare(sql).all(...params) as Row[];
  const deps: TodoDeps = { run, workerId: "W-01" };
  return { db, deps };
}

test("맡은 어르신만 · 전담복지사 보고 줄과 빈 줄은 빼고 · 꼬리표 합치기 · 항목 없으면 기타", async () => {
  const { db, deps } = fakeDb();
  db.exec(`INSERT INTO "체크할점" VALUES ('R3', 3, 'E-2', '2026-12-10', NULL, '우편물 확인', '다음 방문 확인')`);
  assert.deepEqual(await openTodos(deps), [
    { elderId: "E-1", date: "12/14", topic: "식사기능·치아", text: "틀니 상태 확인", missed: "12/15" },
    { elderId: "E-2", date: "12/10", topic: "기타", text: "보일러 고쳤는지 보기" },
    { elderId: "E-2", date: "12/10", topic: "기분·정서", text: "기분 · 이번에 확인 안 됨" }, // 앞선 할 일이 없으면 그대로
    { elderId: "E-2", date: "12/10", topic: "기타", text: "우편물 확인" }, // 항목이 비면 기타로 보여 줘요
  ]);
});

test("알아 둘 점: 항목이 빈(NULL) 줄은 보기의 '기타' 끝내기 규칙에 안 걸려서, 다음 방문 뒤에도 남아요", async () => {
  const { db, deps } = fakeDb();
  db.exec(`
    INSERT INTO "체크할점" VALUES ('R3', 3, 'E-2', '2026-12-10', NULL, '우편물 확인', '다음 방문 확인');
    INSERT INTO "방문기록" VALUES ('R5', 'E-2', '2026-12-16', '2026-12-16T01:00:00Z', '방문', '연결됨', NULL, NULL);
  `);
  assert.deepEqual((await openTodos(deps)).filter((t) => t.elderId === "E-2").map((t) => t.text), ["기분 · 이번에 확인 안 됨", "우편물 확인"]);
});

test("그 항목 이야기가 다음 기록에 나오면 사라져요 (기타는 다음에 만난 방문 기록)", async () => {
  const { db, deps } = fakeDb();
  db.exec(`
    INSERT INTO "방문기록" VALUES ('R4', 'E-1', '2026-12-16', '2026-12-16T01:00:00Z', '방문', NULL, NULL, NULL);
    INSERT INTO "상태" VALUES ('R4', 'E-1', '2026-12-16', '식사기능·치아', '양호');
    INSERT INTO "방문기록" VALUES ('R5', 'E-2', '2026-12-16', '2026-12-16T01:00:00Z', '방문', '연결됨', NULL, NULL);
  `);
  assert.deepEqual((await openTodos(deps)).map((t) => `${t.elderId} ${t.topic}`), ["E-2 기분·정서"]);
});

test("언급 없음이거나 전화로만 이야기하면 남아 있어요", async () => {
  const { db, deps } = fakeDb();
  db.exec(`
    INSERT INTO "방문기록" VALUES ('R4', 'E-1', '2026-12-16', '2026-12-16T01:00:00Z', '방문', NULL, NULL, NULL);
    INSERT INTO "상태" VALUES ('R4', 'E-1', '2026-12-16', '식사기능·치아', '언급 없음');
    INSERT INTO "방문기록" VALUES ('R5', 'E-2', '2026-12-16', '2026-12-16T01:00:00Z', '전화', '연결됨', NULL, NULL);
  `);
  assert.deepEqual((await openTodos(deps)).map((t) => `${t.elderId} ${t.topic}`), ["E-1 식사기능·치아", "E-2 기타", "E-2 기분·정서"]);
});

test("mergeMissed: 같은 항목이라도 할 일이 다른 줄끼리는 합치지 않아요", () => {
  const out = mergeMissed([
    { 일자: "2026-12-10", 항목: "식사량", 할_일: "점심 드셨는지" },
    { 일자: "2026-12-11", 항목: "식사량", 할_일: "반찬 남기시는지" },
    { 일자: "2026-12-12", 항목: "식사량", 할_일: "식사량 · 이번에 확인 안 됨" },
  ]);
  assert.deepEqual(out.map((t) => [t.할_일, t.놓침]), [["점심 드셨는지", "2026-12-12"], ["반찬 남기시는지", "2026-12-12"]]);
});
