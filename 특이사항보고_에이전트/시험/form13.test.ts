import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import { readFileSync } from "node:fs";
import { buildForm13Prompt, collectCase, draftKinds, fillForm13, hidePrivate, makeForm13, type Case } from "../사이트에_넣을_것/lib/form13.ts";

const elder = {
  가명: "최금순", 성별: "여", 출생연도: 1956, 시군구: "달서구", 행정동: "장기동", 소득자격: "차상위", 대상자군: "일반돌봄군", 특화지원: null,
  서비스_개시일: "2025-03-17", 비상연락처_관계: "딸", 비상연락처_번호: "010-0000-0049",
  가족사항: "남편과 사별하고 혼자 살고 있음.", 사회참여: '시장에 한 달에 한두 번 나간다. 이웃과 주 1~2회 오간다. "시장 한 바퀴 도는 게 운동이다."라고 하심', 경제상태: "차상위계층.", 주거환경: "장기누림타운아파트 4층.",
  신체_상담기록: "백내장, 이석증으로 약을 복용 중. 계단은 난간을 잡고 오르내림.", 정신_상담기록: null,
};
const memo049 = "전화 두 번 안 받아서 방문함. 방 바닥에 주저앉아 계심. 어지러워서 못 일어난다고 하심. 119 신고함. 전담 선생님과 따님께 연락함. 구급차로 응급실 가심.";
const e049: Case = {
  종류: "급격한 건강악화", 처리결과: "서비스 중지", 어르신: elder, 사건: 3, 기록: [
    { 일자: "2026-12-09", 시각: "09:00", 방식: "전화", 메모: "전화로 안부 물음. 전화 줘서 고맙다고 하심." },
    { 일자: "2026-12-10", 시각: "09:40", 방식: "전화", 메모: "전화함. 받지 않음." },
    { 일자: "2026-12-10", 시각: "13:40", 방식: "전화", 메모: "다시 전화함. 받지 않음. 방문하기로 함." },
    { 일자: "2026-12-10", 시각: "14:10", 방식: "방문", 메모: memo049 },
  ],
};
const memo009 = "어르신 댁에 가 보니 오른쪽 손목이 많이 부어 있었습니다. 어제저녁 욕실에서 미끄러져 넘어지셨다고 합니다. 전담 선생님께 바로 연락드렸고, 따님과 통화해서 오늘 정형외과에 가시기로 했습니다.";
const e009: Case = { 종류: "사고(부상·입원)", 처리결과: "계속+관찰 강화", 어르신: { ...elder, 소득자격: "기초생활수급자" }, 사건: 0, 기록: [{ 일자: "2026-12-04", 시각: "12:05", 방식: "방문", 메모: memo009 }] };
const good049 = { 조치: ["R4-4", "R4-5", "R4-6"], 발생장소: { 값: "댁내", 장소: "방 바닥", 문장: "R4-2" }, 발생일시: "없음", 원인: "없음", 발견: { 누가: "생활지원사", 문장: "R4-2" } };
const none = { 조치: [], 발생장소: { 값: "모름", 장소: "", 문장: "없음" }, 발생일시: "없음", 원인: "없음", 발견: { 누가: "모름", 문장: "없음" } };
/** 사건 기록이 메모 하나뿐인 어르신 */
const one = (메모: string, answer: object = {}) => fillForm13({ ...e009, 기록: [{ ...e009.기록[0], 메모 }] }, { ...none, ...answer });

test("사건 날과 앞 며칠의 기록을 모두 시간순으로, 원문 그대로 잇는다", () => {
  const { form } = fillForm13(e049, good049);
  assert.equal(form.detail, ["2026-12-09 09:00 전화 - 전화로 안부 물음. 전화 줘서 고맙다고 하심.", "2026-12-10 09:40 전화 - 전화함. 받지 않음.",
    "2026-12-10 13:40 전화 - 다시 전화함. 받지 않음. 방문하기로 함.", `2026-12-10 14:10 방문 - ${memo049}`].join("\n"));
  assert.deepEqual([form.found, form.finder, form.place], ["2026-12-10 14:10", "담당 생활지원사 (확인 필요)", "댁내"]);
});

test("조치현황은 AI가 고른 문장의 원문이고, 없는 번호는 버린다", () => {
  assert.equal(fillForm13(e049, { ...good049, 조치: ["R4-5", "R4-4", "R4-4", "R9-9", "119 신고함", 3, null] }).form.action,
    "119 신고함 (2026-12-10 14:10 방문 기록)\n전담 선생님과 따님께 연락함 (2026-12-10 14:10 방문 기록)\n전담복지사 처리: 서비스 중지");
});

test("AI가 무슨 글을 보내도 초안에 들어가지 않는다", () => {
  const lie = "뇌졸중으로 119 신고하고 14:30 입원함";
  const d = fillForm13(e009, { 조치: [lie], 경위: lie, 발생장소: { 값: "댁외", 장소: lie, 문장: "R1-1" }, 발생일시: lie, 원인: lie, 발견: { 누가: lie, 문장: "R1-1" }, 상세내용: lie });
  assert.doesNotMatch(JSON.stringify(d), /119|뇌졸중|14:30|입원함/);
});

test("사고 앞날에 한 일은 조치에 넣지 않고, 그날 먼저 남긴 기록의 신고는 넣는다", () => {
  const action = (일자: string, 메모: string) => fillForm13({ ...e009, 기록: [{ 일자, 시각: "09:00", 방식: "전화", 메모 }, e009.기록[0]], 사건: 1 }, { ...none, 조치: ["R1-1", "R2-3"] }).form.action;
  assert.doesNotMatch(action("2026-12-02", "감기로 병원 다녀오심."), /감기/);
  assert.match(action("2026-12-04", "따님이 119를 불렀다고 함."), /^따님이 119를 불렀다고 함 \(2026-12-04 09:00 전화 기록\)\n.*정형외과/);
});

test("언제·왜 일어났는지 모르면 비우고 물어본다. 물어볼 것은 셋까지", () => {
  const d = fillForm13(e049, good049);
  assert.deepEqual([d.form.at, d.form.cause], ["", ""]);
  assert.deepEqual(d.물어볼것, ["증상이 언제 시작됐나요?", "119에 몇 시에 신고했나요?", "어느 병원인가요?"]);
  assert.deepEqual(d.사고유형_후보, ["위기 예방(대응) 사례", "기타"]);
});

test("원인은 기록의 문장 그대로, 사람이 확인하라고 적는다", () => {
  assert.equal(fillForm13(e009, { ...none, 원인: "R1-2" }).form.cause, "어제저녁 욕실에서 미끄러져 넘어지셨다고 합니다 (확인 필요)");
});

test("날짜나 시각이 헷갈리면 짐작하지 않는다", () => {
  const at = (메모: string, id = "R1-1") => one(메모, { 발생일시: id }).form.at;
  assert.equal(at(memo009, "R1-2"), "2026-12-03 저녁 (시각 확인 필요)");
  assert.equal(at(memo009, "R1-1"), ""); // 때를 말하지 않은 문장
  assert.equal(at("어제 오후 3시쯤 넘어지셨대요."), "2026-12-03 오후 3시쯤 (확인 필요)");
  assert.equal(at("아침에 넘어지셨대요."), "2026-12-04 아침 (시각 확인 필요)");
  assert.equal(at("그저께 저녁에 넘어지셨대요."), "2026-12-02 저녁 (시각 확인 필요)");
  assert.equal(at("12시에 점심 드시고 1시쯤 미끄러지심."), "2026-12-04 (시각 확인 필요)");
  assert.equal(at("1시쯤 미끄러지심."), "2026-12-04 1시쯤 (오전·오후 확인 필요)");
  assert.equal(at("어젯밤 11시쯤 침대에서 떨어지심."), "2026-12-03 밤 11시쯤 (확인 필요)");
  for (const memo of ["엊그제 저녁에 넘어지셨대요.", "그그저께 저녁에 넘어지셨대요.", "지난주 토요일 저녁에 넘어지셨대요.", "지난 주 아침에 넘어지셨대요.", "3일 전 아침에 넘어지셨대요.",
    "12/8 밤 11시에 넘어지심.", "한 달 전 저녁에 넘어지셨대요.", "열흘 전쯤 밤에 넘어지셨대요.", "어제는 괜찮으셨는데 오늘 아침에 넘어지셨대요.", "혈압이 낮음."]) assert.equal(at(memo), "", memo);
});

test("때를 말한 문장이 없으면 원인 문장의 시각을 쓰지 않는다", () => {
  assert.equal(one("문턱에 걸려 넘어지셔서 오후 2시에 119에 신고함.", { 원인: "R1-1" }).form.at, "");
});

test("다음 날 알게 된 사고는 사고가 난 날의 신고도 넣는다", () => {
  const log = (일자: string, 시각: string, 메모: string) => ({ 일자, 시각, 방식: "전화", 메모 });
  const c = { ...e009, 사건: 3, 기록: [log("2026-12-02", "10:00", "감기로 병원 다녀오심."), log("2026-12-03", "19:10", "따님이 119에 신고했다고 함."), log("2026-12-03", "21:00", "집에 오셨다고 함."), log("2026-12-04", "10:00", "어제 저녁에 넘어지셨다고 하심.")] };
  const { form } = fillForm13(c, { ...none, 발생일시: "R4-1", 조치: ["R1-1", "R2-1"] });
  assert.equal(form.action, "따님이 119에 신고했다고 함 (2026-12-03 19:10 전화 기록)\n전담복지사 처리: 계속+관찰 강화");
  assert.equal(form.detail.split("\n").length, 4);
});

test("장소는 문장에 적힌 곳과 맞을 때만 쓴다", () => {
  const go = (메모: string, 값: string, 장소: string) => { const f = one(메모, { 발생장소: { 값, 장소, 문장: "R1-1" } }).form; return [f.place, f.placeEtc]; };
  assert.deepEqual(go("화장실에서 넘어지심.", "댁내", "화장실"), ["댁내", ""]);
  assert.deepEqual(go("시장 앞에서 넘어지심.", "댁외", "시장 앞"), ["댁외", "시장 앞"]);
  assert.deepEqual(go("병원 화장실에서 넘어지심.", "댁외", "병원 화장실"), ["댁외", "병원 화장실"]);
  for (const [memo, 값, 장소] of [["병원 화장실에서 넘어지심.", "댁내", "화장실"], ["넘어지셔서 다치심.", "댁내", ""], ["거실에서 넘어지심.", "댁외", "거실"], ["시장에서 넘어지심.", "댁내", "시장"], ["넘어지심.", "댁외", "경로당"], ["방문해 보니 넘어져 계심.", "댁내", "방문"]])
    assert.deepEqual(go(memo, 값, 장소), ["", ""], memo);
});

test("발견한 사람은 그 문장에 나올 때만, 생활지원사는 직접 가서 본 것만", () => {
  const who = (메모: string, 누가: string) => { const f = one(메모, { 발견: { 누가, 문장: "R1-1" } }).form; return [f.finder, f.found]; };
  assert.deepEqual(who("부엌 바닥에 쓰러져 계심.", "생활지원사"), ["담당 생활지원사 (확인 필요)", "2026-12-04 12:05"]);
  assert.deepEqual(who("오전 10시 20분에 가서 쓰러져 계신 것을 처음 발견함.", "생활지원사"), ["담당 생활지원사 (확인 필요)", ""]);
  const daughter = "따님이 오전 8시에 쓰러져 계신 어르신을 처음 발견했다고 하심.";
  assert.deepEqual(who(daughter, "생활지원사"), ["", ""]);
  assert.deepEqual(who(daughter, "가족"), ["가족 (확인 필요)", ""]);
  assert.deepEqual(who(daughter, "이웃"), ["", ""]);
  assert.equal(fillForm13(e049, { ...none, 발견: { 누가: "생활지원사", 문장: "R2-2" } }).form.finder, ""); // 전화 기록
});

test("안 한 119·병원은 묻지 않는다", () => {
  for (const memo of ["119 부르자고 했는데 싫다고 하심.", "119 부를지 여쭤보려고 함.", "119는 안 불렀음.", "119에 신고한 건 아니고 차로 감.", "병원에 간 건 아니고 집에 계심.", "병원은 안 가신다고 함."])
    assert.doesNotMatch(one(memo).물어볼것.join(), /119|병원/, memo);
  assert.match(one("못 일어나셔서 119 불렀음. 병원 가심.").물어볼것.join(), /119에 몇 시.*어느 병원/);
});

test("생활환경은 상담 기록의 문장 그대로, 어르신 말씀은 뺀다", () => {
  assert.equal(fillForm13(e049, null).form.env, "가족: 남편과 사별하고 혼자 살고 있음.\n사회관계: 시장에 한 달에 한두 번 나간다. 이웃과 주 1~2회 오간다.\n건강: 백내장, 이석증으로 약을 복용 중.\n경제: 차상위계층.");
});

test("DB에서 아는 칸: 기초연금은 '일반', 주소는 동까지, 생일은 연도만", () => {
  const f = (소득자격: string) => fillForm13({ ...e049, 어르신: { ...elder, 소득자격 } }, null).form;
  assert.equal(f("기초연금수급자").recv, "일반");
  assert.equal(f("기초생활수급자").recv, "기초");
  assert.equal(f("차상위").recv, "차상위");
  assert.equal(f("차상위").addr, "대구광역시 달서구 장기동");
  assert.equal(f("차상위").birth, "1956년 (월일 확인 필요)");
  assert.equal(f("차상위").grp, "일반");
  assert.equal(f("차상위").special, ""); // 빈칸이 '아니오'인지 '모름'인지 알 수 없어서 비워 둬요
  assert.deepEqual(f("차상위").types, []); // 사고유형은 사람이 골라요
});

test("AI 답이 없거나 이상해도 멈추지 않고, 성공으로 치지 않는다", () => {
  for (const bad of [null, undefined, [], "글", 3, {}, { 조치: "글" }, { 조치: [null, 1], 발생장소: [] }, { ...none, 조치: ["R99-9"] }, { 조치: [], 발생장소: null, 발생일시: null, 원인: null, 발견: null }]) {
    const d = fillForm13(e049, bad);
    assert.deepEqual([d.form.sigungu, d.AI_성공], ["달서구", false]);
  }
  assert.equal(fillForm13(e049, none).AI_성공, true);
});

test("이름·연락처·주소·상담 내용은 AI에게 보내지 않는다", () => {
  const { user } = buildForm13Prompt({ ...e049, 기록: [...e049.기록, { 일자: "2026-12-10", 시각: "", 방식: "전화", 메모: "최금순 님 따님 010-1234-5678, 장기누림타운아파트 103동 502호. 옆집 김영수 할아버지가 달서구 장기로 123으로 오심. (+82) 10-1234-5678, 01012345678, 400101-2345678. 딸 이미영에게 전화함. 죽전길 119에 사심. 성서로 123번길 7임." }] });
  for (const secret of ["최금순", "금순", "5678", "장기누림타운", "502", "장기동", "장기로", "죽전길", "번길", "김영수", "이미영", "400101", "이석증", "차상위", "사별"]) assert.ok(!user.includes(secret), secret);
  assert.match(user, /★사건 기록/);
  assert.match(user, /\[R4-4\] 119 신고함\./);
});

test("가려도 119와 사람 관계는 AI가 알아볼 수 있다", () => {
  const text = "전화로 119 신고함. 전담 선생님과 이웃 할머니, 이웃 아저씨께 연락함. 보호자 연락함. 아들 이송함. 10시로 예약함.";
  assert.equal(hidePrivate(text, "박순자"), text);
});

test("가린 이름이 초안에는 원문 그대로 남는다", () => {
  assert.match(one("옆집 김영수 할아버지가 119 부름.", { 조치: ["R1-1"] }).form.action, /^옆집 김영수 할아버지가 119 부름 \(/);
});

test("문장을 나눌 때 숫자는 나누지 않고, 붙여 쓴 문장은 나눈다", () => {
  const { user } = buildForm13Prompt({ ...e009, 기록: [{ ...e009.기록[0], 메모: "열이 38.5도임.119 부름.\n병원 가심" }] });
  assert.match(user, /\[R1-1\] 열이 38\.5도임\.\n\[R1-2\] 119 부름\.\n\[R1-3\] 병원 가심/);
});

test("정한 종류만 초안을 만든다", () => {
  assert.deepEqual(draftKinds("서비스 거부;사고(부상·입원)"), ["사고(부상·입원)"]);
  assert.deepEqual(draftKinds("학대 의심"), []);
});

// ---------- DB (진짜 D1 대신 같은 SQLite로 답하는 가짜 서버) ----------
const { DatabaseSync } = await import("node:sqlite" as string);
const schema = readFileSync(new URL("./시험용_표.sql", import.meta.url), "utf8");
let db = new DatabaseSync(":memory:"), server: Server, asked = 0, aiDown = false, busy = 0, stuck = false, whileAsking = () => {};
const saved = { ...process.env };
before(async () => {
  server = createServer(async (req, res) => {
    let body = "";
    for await (const c of req) body += c;
    const send = (status: number, x: unknown) => res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(x));
    if (req.url?.includes("interactions")) {
      asked++;
      whileAsking();
      if (busy-- > 0) return send(503, {});
      return aiDown ? send(400, {}) : send(200, { steps: [{ type: "model_output", content: [{ text: JSON.stringify(good049) }] }] });
    }
    const { sql, params } = JSON.parse(body);
    if (stuck && sql.includes("AI사용")) return; // 횟수를 세는 DB가 답하지 않는 척
    try { send(200, { success: true, result: [{ success: true, results: db.prepare(sql).all(...params) }] }); } catch (e) { send(400, { success: false, errors: [String(e)] }); }
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  const url = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  Object.assign(process.env, { CLOUDFLARE_API_BASE: url, CLOUDFLARE_ACCOUNT_ID: "a", CLOUDFLARE_D1_DATABASE_ID: "d", CLOUDFLARE_API_TOKEN: "t", GEMINI_API_KEY: "k", GEMINI_BASE_URL: url });
});
after(() => { server.closeAllConnections(); server.close(); process.env = saved; });
beforeEach(() => {
  asked = 0; aiDown = false; busy = 0; stuck = false; whileAsking = () => {};
  db = new DatabaseSync(":memory:");
  db.exec(schema);
  const e: Record<string, unknown> = { 사례번호: "E-049", 담당_생활지원사: "W-04", ...elder };
  db.prepare(`INSERT INTO "어르신" (${Object.keys(e).map((k) => `"${k}"`)}) VALUES (${Object.keys(e).map(() => "?")})`).run(...Object.values(e));
  const visit = db.prepare(`INSERT INTO "방문기록" ("기록번호", "사례번호", "일자", "시작시간", "방식", "메모") VALUES (?, 'E-049', ?, ?, ?, ?)`);
  [["v3", "2026-12-10", "14:10", "방문", memo049], ["v2", "2026-12-10", "13:40", "전화", "다시 전화함. 받지 않음."], ["v1", "2026-12-10", "09:40", "전화", "전화함. 받지 않음."],
    ["v0", "2026-12-09", "09:00", "전화", "전화로 안부 물음."], ["old", "2026-12-06", "09:00", "전화", "오래된 기록"], ["after", "2026-12-11", "09:00", "전화", "다음 날 기록"]].forEach((r) => visit.run(...r));
  db.prepare(`INSERT INTO "긴급" ("긴급번호", "사례번호", "기록번호", "종류", "내용", "처리결과") VALUES ('u1', 'E-049', 'v3', '급격한 건강악화', ?, '서비스 중지')`).run(memo049);
});
const card = () => db.prepare(`SELECT * FROM "긴급" WHERE "긴급번호" = 'u1'`).get() as Record<string, string | null>;
const set = (column: string, value: string | null) => db.prepare(`UPDATE "긴급" SET "${column}" = ?`).run(value);
const fails = (status: number) => (e: unknown) => (e as { status: number }).status === status;

test("사건 날과 앞 3일의 기록을 시간순으로 모은다", async () => {
  const c = await collectCase(card() as never);
  assert.deepEqual(c.기록.map((r) => `${r.일자} ${r.시각}`), ["2026-12-09 09:00", "2026-12-10 09:40", "2026-12-10 13:40", "2026-12-10 14:10"]);
  assert.equal(c.사건, 3);
});

test("전담복지사가 직접 올린 긴급은 카드 내용과 우리나라 시각을 쓴다", async () => {
  const c = await collectCase({ ...card(), 기록번호: null, 내용: "쓰러지셨다고 전화 옴", 등록시각: "2026-12-09T16:30:00.000Z" } as never);
  assert.deepEqual(c.기록[c.사건], { 일자: "2026-12-10", 시각: "01:30", 방식: "전담복지사 등록", 메모: "쓰러지셨다고 전화 옴" });
});

test("초안을 저장하고, 두 번째부터는 사람이 고친 것을 그대로 돌려준다", async () => {
  const first = await makeForm13("u1");
  assert.equal(first.저장됨, true);
  const stored = JSON.parse(card().서식13호!);
  assert.equal(stored.sigungu, "달서구");
  assert.deepEqual(stored.초안정보.물어볼것, first.물어볼것);
  set("서식13호", JSON.stringify({ ...stored, cause: "사람이 고침" }));
  const again = await makeForm13("u1");
  assert.equal(again.form.cause, "사람이 고침");
  assert.deepEqual(again.물어볼것, first.물어볼것);
  assert.equal(asked, 1);
});

test("오분류, 처리 전, 정하지 않은 종류, 없는 카드는 AI를 부르지 않고 알려 준다", async () => {
  await assert.rejects(makeForm13("없음"), fails(404));
  set("처리결과", "오분류"); await assert.rejects(makeForm13("u1"), fails(409));
  set("처리결과", null); await assert.rejects(makeForm13("u1"), fails(409));
  set("처리결과", "종결"); set("종류", "서비스 거부"); await assert.rejects(makeForm13("u1"), fails(422));
  assert.equal(asked, 0);
});

test("AI가 멈추면 아는 칸만 돌려주고 저장하지 않아서 다시 만들 수 있다", async () => {
  aiDown = true;
  const d = await makeForm13("u1");
  assert.deepEqual([d.AI_성공, d.저장됨, d.form.name, card().서식13호], [false, false, "최금순(가명)", null]);
  aiDown = false;
  assert.equal((await makeForm13("u1")).저장됨, true);
});

test("만드는 사이에 오분류로 바꾸면 저장하지 않는다", async () => {
  whileAsking = () => set("처리결과", "오분류");
  await assert.rejects(makeForm13("u1"), fails(409));
  assert.equal(card().서식13호, null);
});

test("만드는 사이에 처리 결과가 다른 값으로 바뀌면 옛 결과를 저장하지 않는다", async () => {
  whileAsking = () => set("처리결과", "종결");
  await assert.rejects(makeForm13("u1"), fails(409));
  assert.equal(card().서식13호, null);
  whileAsking = () => {};
  assert.match((await makeForm13("u1")).form.action, /전담복지사 처리: 종결/);
});

test("AI가 멈춘 사이에 오분류로 바뀌거나 사람이 저장했으면 옛 초안을 돌려주지 않는다", async () => {
  aiDown = true;
  whileAsking = () => set("처리결과", "오분류");
  await assert.rejects(makeForm13("u1"), fails(409));
  set("처리결과", "종결");
  whileAsking = () => set("서식13호", JSON.stringify({ cause: "사람이 씀" }));
  const d = await makeForm13("u1");
  assert.deepEqual([d.form.cause, d.저장됨], ["사람이 씀", true]);
});

test("AI가 빈 답을 주면 저장하지 않아서 다시 만들 수 있다", async () => {
  let answer: unknown = {};
  const tools = { runSql: async (sql: string, params: string[]) => db.prepare(sql).all(...params), ask: async () => answer };
  assert.equal((await makeForm13("u1", tools)).저장됨, false);
  answer = good049;
  assert.match((await makeForm13("u1", tools)).form.action, /^119 신고함/);
});

test("직접 올린 긴급도 그날의 기록 사이에 시간순으로 들어간다", async () => {
  const c = await collectCase({ ...card(), 기록번호: null, 내용: "쓰러지셨다고 전화 옴", 등록시각: "2026-12-10T03:00:00.000Z" } as never);
  assert.deepEqual(c.기록.map((r) => r.시각), ["09:00", "09:40", "12:00", "13:40", "14:10"]);
  assert.equal(c.사건, 2);
});

test("오류에 섞인 개인정보를 로그에 남기지 않는다", async () => {
  const logs: unknown[] = [], real = console.error;
  console.error = (...x: unknown[]) => { logs.push(...x); };
  await makeForm13("u1", { runSql: async (sql: string, params: string[]) => db.prepare(sql).all(...params), ask: async () => { throw new Error("최금순 010-0000-0049"); } });
  console.error = real;
  assert.doesNotMatch(logs.map(String).join(), /최금순|0049/);
});

test("사이트에 이미 있는 DB·AI 연결을 넣어서 쓸 수 있다", async () => {
  let prompts = 0;
  const tools = { runSql: async (sql: string, params: string[]) => db.prepare(sql).all(...params), ask: async () => { prompts++; return good049; } };
  assert.equal((await makeForm13("u1", tools)).저장됨, true);
  assert.deepEqual([prompts, asked], [1, 0]);
});

test("DB 설정이 없으면 503으로 알려 준다", async () => {
  const token = process.env.CLOUDFLARE_API_TOKEN;
  delete process.env.CLOUDFLARE_API_TOKEN;
  await assert.rejects(makeForm13("u1"), fails(503));
  process.env.CLOUDFLARE_API_TOKEN = token;
});

// ---------- AI 사용 횟수 ----------
const used = () => db.prepare(`SELECT "에이전트", "횟수" FROM "AI사용"`).all().map((r: object) => ({ ...r }));

test("AI를 부르면 '특이사항 보고'로 센다. 저장된 초안을 다시 볼 때는 세지 않는다", async () => {
  await makeForm13("u1");
  await makeForm13("u1");
  assert.deepEqual(used(), [{ 에이전트: "특이사항 보고", 횟수: 1 }]);
});

test("실패해서 다시 부른 것도 센다", async () => {
  busy = 1;
  assert.equal((await makeForm13("u1")).저장됨, true);
  assert.deepEqual(used(), [{ 에이전트: "특이사항 보고", 횟수: 2 }]);
});

test("횟수를 세지 못해도 초안은 그대로 만든다", async () => {
  db.exec(`DROP TABLE "AI사용"`);
  assert.equal((await makeForm13("u1")).저장됨, true);
});

test("횟수를 세는 DB가 답하지 않아도 오래 기다리지 않는다", async () => {
  stuck = true;
  const began = Date.now();
  assert.equal((await makeForm13("u1")).저장됨, true);
  assert.ok(Date.now() - began < 5000);
});

test("사이트의 AI 연결을 쓰면 사이트가 세도록 여기서는 세지 않는다", async () => {
  await makeForm13("u1", { runSql: async (sql: string, params: string[]) => db.prepare(sql).all(...params), ask: async () => good049 });
  assert.deepEqual(used(), []);
});
