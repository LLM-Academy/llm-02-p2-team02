import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { createServer, type IncomingMessage, type Server } from "node:http";
import { readFileSync } from "node:fs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { findElder, listElders } from "../lib/elders.ts";
import { isDate, recentHistory, saveRecord, toMemoOnlyRecord, toMissedRecord, toRecord, toRow, triedToday, unsavedKeys } from "../lib/records.ts";
import { mergeMissed, nextVisitTodos } from "../lib/todos.ts";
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
const sql = (name: string) => readFileSync(new URL(`../db/${name}.sql`, import.meta.url), "utf8");
const schema = ["방문기록_표", "전체_표", "태그_표"].map(sql).join("\n");
const ELDER = `INSERT INTO "어르신" ("사례번호", "담당_생활지원사", "가명", "평소", "서비스상태", "가족사항") VALUES (?, 'W-07', '김시험', '하루 두 끼, 말수가 적음', '서비스중', '딸 1명')`;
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
  for (const id of ["E-001", "E-002"]) db.prepare(ELDER).run(id);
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
  assert.equal(row.업무내용_초안, "긴급."); // 시작말은 프로그램이 붙여요 (긴급이면 "긴급."만)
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
  const { history } = await recentHistory((await findElder("E-001"))!, "2026-12-15");
  assert.deepEqual(history.map((h) => h.메모), ["앞앞", "앞"]);
  assert.equal((history[1].태그 as { 식사량: { 양: { 값: string } } }).식사량.양.값, "소량");
});

test("DB에서 지난 기록을 못 읽어도 태그 나누기는 멈추지 않는다", async () => {
  connect();
  const elder = (await findElder("E-001"))!;
  broken = { status: 500, body: {} };
  assert.equal((await recentHistory(elder, "2026-12-15")).history.length, 0);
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

const one = (more: object) => ({ 항목: "기타", 할_일: "확인", 누가: "다음 방문 확인", 긴급: [], 직접_표시: [], 신호: "", 비교한_기록: "", 소식: "", 근거: "", ...more });
const all = (table: string) => db.prepare(`SELECT * FROM "${table}" ORDER BY 1, 2`).all();

test("나눈 표: 방문기록에 한 번 저장하면 나머지 표가 저절로 채워진다", async () => {
  connect();
  const r = toRecord({ ...base, 방식: "방문" }, memo, {
    ...result, 통화_상대: "보호자",
    변화한_점: [{ 항목: "식사량", 방향: "나빠짐", 지난_방문과_비교: "처음", 내용: "죽만 드심", 근거: "죽을 조금 드셨어요", 이유: ["아프대요", "입맛이 없대요"], 이유_원문: "", 지난: "화면에서만" }],
    체크해야_할_점: [...result.체크해야_할_점, one({ 긴급: ["학대 의심"], 직접_표시: ["학대 의심"], 신호: "자기방임 의심", 비교한_기록: "2026-12-01" })],
  }, [], { ...fields, 가족사항: { 값: "딸이 옴", 출처: "AI" }, 신체_고려사항: { 값: ["시력", "치아"], 출처: "AI" } });
  await saveRecord(r);
  const [row] = saved();
  assert.deepEqual([row.방식, row.통화_상대, row.식사량, row.끼니], ["방문", "보호자", "소량", null]);
  assert.equal(all("상태").length, 10);
  const fall = all("상태").find((x: { 소분류: string }) => x.소분류 === "거동·낙상");
  assert.deepEqual([fall.사례번호, fall.일자, fall.낙상], ["E-001", "2026-12-18", "언급 없음"]);
  const [c] = all("변화한점");
  assert.deepEqual([c.순서, c.항목, c.지난_방문과_비교, c.이유, c.이유_원문], [1, "식사량", "처음", "아프대요;입맛이 없대요", null]);
  assert.deepEqual(all("체크할점").map((x: Record<string, unknown>) => [x.순서, x.긴급, x.직접_표시, x.신호, x.비교한_기록]), [[1, "사고(부상·입원)", null, null, null], [2, "학대 의심", "학대 의심", "자기방임 의심", "2026-12-01"]]);
  assert.deepEqual([all("상담기록")[0].가족사항, all("상담기록")[0].신체_고려사항], ["딸이 옴", "시력;치아"]);
  assert.equal(all("사고기록")[0].발생장소, "댁내");
  assert.deepEqual([all("긴급").length, all("긴급")[0].종류, all("긴급")[0].내용], [1, "사고(부상·입원);학대 의심", memo]);
  assert.equal(db.prepare('SELECT "가명", "변화한점" FROM "방문_한눈에"').all()[0].변화한점, "식사량 나빠짐(처음)");
});

test("나눈 표: 기록을 고치면 같이 바뀌고, 긴급은 두 번 올라가지 않고 처리결과가 남는다", async () => {
  connect();
  await saveRecord(toRecord(base, memo, result, []));
  db.exec(`UPDATE "긴급" SET "처리결과" = '종결'`);
  db.exec(schema);
  db.prepare('UPDATE "방문기록" SET "상태" = ?, "체크해야할점" = "체크해야할점"').run(JSON.stringify({ "기분·정서": { 값: "주의" } }));
  assert.deepEqual(all("상태").map((x: { 소분류: string }) => x.소분류), ["기분·정서"]);
  assert.deepEqual(all("긴급").map((x: { 처리결과: string }) => x.처리결과), ["종결"]);
});

test("나눈 표: 태그 없이 들어온 더미 기록과 긴급 아닌 기록은 건드리지 않는다", async () => {
  connect();
  db.exec(`INSERT INTO "방문기록" ("기록번호", "사례번호", "일자", "메모", "긴급") VALUES ('더미-1', 'E-001', '2026-12-01', '더미', '예')`);
  await saveRecord(toRecord(base, "메모", validate({}, "메모", tags).result, []));
  for (const t of ["긴급", "변화한점", "체크할점", "상담기록", "사고기록"]) assert.equal(all(t).length, 0, t);
  assert.equal(all("상태").length, 10);
});

test("남은할일: 그 항목 이야기가 다음 기록에 나오면 빠지고, 기타는 다음 방문 때 빠진다", async () => {
  connect();
  const save = async (id: string, day: string, 방식: "방문" | "전화", raw: object) => saveRecord(toRecord({ ...base, 기록번호: id, 방문일: day, 방식 }, memo, validate(raw, memo, tags).result, []));
  const left = () => db.prepare('SELECT "할_일" FROM "남은할일" ORDER BY "순서"').all().map((x: { 할_일: string }) => x.할_일);
  await save("1", "2026-12-01", "방문", { 체크해야_할_점: [one({ 항목: "식사량", 할_일: "식사" }), one({ 항목: "기분·정서", 할_일: "기분" }), one({ 할_일: "기타" })] });
  assert.deepEqual(left(), ["식사", "기분", "기타"]);
  await save("2", "2026-12-02", "전화", { 식사량: [{ 칸: "양", 값: "보통", 근거: "죽을 조금 드셨어요" }] });
  assert.deepEqual(left(), ["기분", "기타"]);
  await save("3", "2026-12-03", "방문", {});
  assert.deepEqual(left(), ["기분"]);
});

test("못 만났어요: 메모와 태그 없이 저장하고, 시도할 때마다 따로 남는다", async () => {
  connect();
  const tries = ["전화 안 받음", "전화 안 받음", "방문했는데 안 계심"];
  for (const [i, why] of tries.entries()) await saveRecord(toMissedRecord({ ...base, 기록번호: `못만남-${i}`, 방식: i < 2 ? "전화" : "방문" }, why));
  assert.deepEqual(saved().map((r: Record<string, unknown>) => [r.안전확인_결과, r.통화_상대, r.메모, r.상태, r.체크해야할점, r.식사량_자세히, r.긴급]), tries.map((why) => [why, "연락 안 됨", "", null, null, null, null]));
  assert.ok(saved().every((r: { 저장시각: string }) => r.저장시각));
  for (const t of ["상태", "변화한점", "체크할점", "긴급"]) assert.equal(all(t).length, 0, t);
  // 못 만난 기록은 다음 태그 나누기에서 지난 기록으로 쓰지 않아요
  const e = (await findElder("E-001"))!;
  assert.deepEqual(await recentHistory(e, "2026-12-31"), { history: [], past: [] });
});

test("메모만 저장: AI가 실패해도 메모 원문은 남고, 태그·통화 상대·업무내용은 비운다", async () => {
  connect();
  await saveRecord(toMemoOnlyRecord({ ...base, 기록번호: "메모만-1", 방식: "전화" }, "점심 드셨대요. 무릎이 아프시대요."));
  const [r] = saved() as Record<string, unknown>[];
  assert.deepEqual([r.메모, r.안전확인_결과, r.통화_상대, r.업무내용_초안, r.상태, r.변화한점, r.체크해야할점, r.식사량, r.긴급, r.방식],
    ["점심 드셨대요. 무릎이 아프시대요.", "연결됨", null, null, null, null, null, null, null, "전화"]);
  for (const t of ["상태", "변화한점", "체크할점", "긴급"]) assert.equal(all(t).length, 0, t);
  // 다음 태그 나누기에는 태그 없는 지난 메모로만 넘어가요 (견본 기록처럼)
  const e = (await findElder("E-001"))!;
  const { history } = await recentHistory(e, "2026-12-31");
  assert.deepEqual(history, [{ 방문일: "2026-12-18", 방식: "전화", 메모: "점심 드셨대요. 무릎이 아프시대요." }]);
});

test("메모를 남기면 안전확인 결과는 연결됨, 메모로 들어온 '연락 안 됨'은 방식을 보고 채운다", () => {
  const row = (통화_상대: string, 방식: "방문" | "전화" = "방문") => toRow(toRecord({ ...base, 방식 }, "메모", validate({ 통화_상대 }, "메모", tags).result, [])).안전확인_결과;
  assert.equal(row("본인"), "연결됨");
  assert.equal(row("보호자", "전화"), "연결됨");
  assert.equal(row("연락 안 됨", "전화"), "전화 안 받음");
  assert.equal(row("연락 안 됨", "방문"), "방문했는데 안 계심");
});

test("못 만났어요 업무내용: 정해진 문장, 같은 날 두 번째 전화는 재시도", async () => {
  connect();
  const e = { ...base, 방식: "전화" as const };
  assert.equal(await triedToday("E-001", base.방문일), false);
  await saveRecord(toMissedRecord({ ...e, 기록번호: "시도-1" }, "전화 안 받음", await triedToday("E-001", base.방문일)));
  assert.equal(await triedToday("E-001", base.방문일), true);
  assert.equal(await triedToday("E-001", "2026-12-19"), false);
  await saveRecord(toMissedRecord({ ...e, 기록번호: "시도-2" }, "전화 안 받음", await triedToday("E-001", base.방문일)));
  assert.deepEqual(saved().map((r: Record<string, unknown>) => r.업무내용_초안), ["전화 안부 확인 시도. 받지 않음.", "전화 안부 확인 재시도. 받지 않음."]);
  assert.equal(toMissedRecord(base, "방문했는데 안 계심").업무내용, "방문 안부 확인 시도. 부재.");
  assert.equal(toMissedRecord(base, "장기부재").업무내용, "안부 확인 못 함. 장기부재.");
});

test("저장할 때 체크해야 할 점의 줄마다 직접_표시가 있다 (다른 화면이 빠뜨려도)", () => {
  const checks = [one({}), one({ 긴급: ["학대 의심"], 직접_표시: ["학대 의심"] }), one({ 직접_표시: ["실종"] })].map((c, i) => (i ? c : Object.fromEntries(Object.entries(c).filter(([k]) => k !== "직접_표시"))));
  const r = toRecord(base, memo, { ...result, 체크해야_할_점: checks as typeof result.체크해야_할_점 }, []);
  // 긴급에서 빠진 것은 직접_표시에도 남기지 않아요
  assert.deepEqual(r.체크해야_할_점.map((c) => c.직접_표시), [[], ["학대 의심"], []]);
});

test("평소를 고친 기록 표: 누가, 언제, 바꾸기 전과 뒤가 남는다", () => {
  connect();
  for (let i = 0; i < 2; i++) db.exec(sql("평소_고친기록_표"));
  db.exec(`INSERT INTO "평소_고친기록" ("사례번호", "고친사람", "바꾸기_전", "바꾼_뒤") VALUES ('E-001', 'W-01', '하루 세 끼', '하루 두 끼')`);
  const [r] = db.prepare('SELECT * FROM "평소_고친기록"').all();
  assert.deepEqual([r.고친사람, r.바꾸기_전, r.바꾼_뒤], ["W-01", "하루 세 끼", "하루 두 끼"]);
  assert.match(r.고친시각, /^\d{4}-\d{2}-\d{2}T/);
});

// 방문 전 알림 (9단계, 신은혜)
test("방문 전 알림: 그 어르신의 '다음 방문 확인'만 오래된 것부터 보여 주고, 끝난 일은 빠진다", async () => {
  connect();
  const save = async (id: string, who: string, day: string, 방식: "방문" | "전화", raw: object) =>
    saveRecord(toRecord({ ...base, 기록번호: id, 사례번호: who, 방문일: day, 방식 }, memo, validate(raw, memo, tags).result, []));
  await save("1", "E-001", "2026-12-01", "방문", { 체크해야_할_점: [one({ 항목: "식사량", 할_일: "식사량 다시 보기" }), one({ 항목: "기분·정서", 할_일: "기분 살피기" })] });
  await save("2", "E-001", "2026-12-04", "방문", { 체크해야_할_점: [one({ 항목: "기타", 할_일: "복지관 신청서 가져다 드리기" }), one({ 항목: "통증·질병", 할_일: "무릎 통증 보고", 누가: "전담복지사 보고" })] });
  await save("3", "E-002", "2026-12-04", "방문", { 체크해야_할_점: [one({ 항목: "기타", 할_일: "다른 어르신 일" })] });
  // 전담복지사 보고 줄과 다른 어르신 줄은 빼고, 오래된 기록부터
  assert.deepEqual((await nextVisitTodos("E-001")).map((t) => [t.일자, t.항목, t.할_일]), [
    ["2026-12-01", "식사량", "식사량 다시 보기"],
    ["2026-12-01", "기분·정서", "기분 살피기"],
    ["2026-12-04", "기타", "복지관 신청서 가져다 드리기"],
  ]);
  // 전화에서 식사 이야기가 나오면 식사량 일은 끝나요. 기타는 다음 '방문' 때까지 남아요
  await save("4", "E-001", "2026-12-05", "전화", { 식사량: [{ 칸: "양", 값: "보통", 근거: "죽을 조금 드셨어요" }] });
  assert.deepEqual((await nextVisitTodos("E-001")).map((t) => t.할_일), ["기분 살피기", "복지관 신청서 가져다 드리기"]);
  // 남은 일이 없는 어르신은 빈 목록
  assert.deepEqual(await nextVisitTodos("E-999"), []);
});

test("방문 전 알림: '기타' 일은 만난 방문에서만 끝나고, [못 만났어요] 방문에는 남는다", async () => {
  connect();
  const e = { ...base, 사례번호: "E-001", 방식: "방문" as const };
  const left = async () => (await nextVisitTodos("E-001")).map((t) => t.할_일);
  await saveRecord(toRecord({ ...e, 기록번호: "기타-1", 방문일: "2026-12-08" }, memo, validate({ 체크해야_할_점: [one({ 항목: "기타", 할_일: "복지관 신청서 가져다 드리기" })] }, memo, tags).result, []));
  // 방문했는데 안 계심 → 못 드렸으니 남아요
  await saveRecord(toMissedRecord({ ...e, 기록번호: "기타-2", 방문일: "2026-12-11" }, "방문했는데 안 계심"));
  assert.deepEqual(await left(), ["복지관 신청서 가져다 드리기"]);
  // 메모만 저장한 방문은 만난 방문이라 끝나요
  await saveRecord(toMemoOnlyRecord({ ...e, 기록번호: "기타-3", 방문일: "2026-12-12" }, "신청서 드렸어요."));
  assert.deepEqual(await left(), []);
  // 안전확인 결과가 비어 있는 예전 방문 기록도 만난 것으로 봐요
  await saveRecord(toRecord({ ...e, 기록번호: "기타-4", 방문일: "2026-12-13" }, memo, validate({ 체크해야_할_점: [one({ 항목: "기타", 할_일: "보일러 고쳤는지 여쭤보기" })] }, memo, tags).result, []));
  await saveRecord(toRecord({ ...e, 기록번호: "기타-5", 방문일: "2026-12-14" }, memo, validate({}, memo, tags).result, []));
  db.exec(`UPDATE "방문기록" SET "안전확인_결과" = NULL WHERE "기록번호" = '기타-5'`);
  assert.deepEqual(await left(), []);
});

test("방문 전 알림: DB가 없으면 빈 목록 (기록은 그대로 남길 수 있어요)", async () => {
  assert.deepEqual(await nextVisitTodos("E-001"), []);
});

test("방문 전 알림: '확인 안 됨' 줄은 같은 항목의 앞선 할 일에 꼬리표로 붙인다 (방식 A)", () => {
  const t = (일자: string, 항목: string, 할_일: string) => ({ 일자, 항목, 할_일 });
  assert.deepEqual(mergeMissed([
    t("2026-12-04", "식사량", "식사량 다시 보기"),
    t("2026-12-04", "통증·질병", "무릎 진료 결과 확인"),
    t("2026-12-04", "통증·질병", "혈압약 드시는지 확인"),
    t("2026-12-08", "식사량", "지난번(2026-12-04) 식사량 감소 → 이번에 확인 안 됨"),
    t("2026-12-08", "통증·질병", "지난번(2026-12-04) 무릎 통증 → 이번에 확인 안 됨"),
    t("2026-12-08", "기분·정서", "지난번(2026-12-01) 말수 줄어듦 → 이번에 확인 안 됨"),
    t("2026-12-08", "기타", "복지관 신청서 가져다 드리기"),
  ]), [
    { ...t("2026-12-04", "식사량", "식사량 다시 보기"), 놓침: "2026-12-08" },
    // 같은 항목이어도 할 일이 다르면 합치지 않고 둘 다 꼬리표를 달아요
    { ...t("2026-12-04", "통증·질병", "무릎 진료 결과 확인"), 놓침: "2026-12-08" },
    { ...t("2026-12-04", "통증·질병", "혈압약 드시는지 확인"), 놓침: "2026-12-08" },
    // 앞선 할 일이 없으면 "확인 안 됨" 줄을 그대로 보여 줘요
    t("2026-12-08", "기분·정서", "지난번(2026-12-01) 말수 줄어듦 → 이번에 확인 안 됨"),
    t("2026-12-08", "기타", "복지관 신청서 가져다 드리기"),
  ]);
});

test("어르신은 DB에서 읽고, 종결된 분은 목록에서 뺀다", async () => {
  connect();
  db.exec(`UPDATE "어르신" SET "서비스상태" = '종결' WHERE "사례번호" = 'E-002'`);
  assert.deepEqual((await listElders()).map((e) => [e.사례번호, e.이름, e.생활지원사]), [["E-001", "김시험(가명)", "W-07"]]);
  const e = (await findElder("E-001"))!;
  assert.deepEqual(e.평소, ["하루 두 끼", "말수가 적음"]);
  assert.equal(await findElder("E-999"), undefined);
  assert.equal(await findElder(null), undefined);
});
