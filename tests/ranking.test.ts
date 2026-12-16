// 오늘의 목록 점수 시험 (채은 12/14 DM 17:59 · 18:31 · 20:59 규칙 · 오늘 = 2026-12-10, 지어낸 어르신)
// 실행: npm test (또는 node --test tests/ranking.test.ts)
import assert from "node:assert/strict";
import { test } from "node:test";
import { SCORE, neglectSignals, scoreAll, scoreElder, worseStreaks, mmseCut, type ChangeEv, type FallEv, type MealEv, type ScoreElder } from "../lib/server/score.ts";

const TODAY = "2026-12-10"; // 목요일 · 최근 4주 = 11/16 주 ~ 12/7 주
const ev = (day: string, n: number) => ({ day, saved: `${day}T0${n}:00:00Z`, recId: `R-${day}-${n}`, way: "방문" as const, quote: `${day} 메모` });
const worse = (item: string, day: string, cmp = "처음", n = 1, state: string | null = "주의"): ChangeEv => ({ ...ev(day, n), item, dir: "나빠짐", cmp, state });
const bad = (item: string, day: string) => worse(item, day, "처음", 1, "나쁨");
const better = (item: string, day: string): ChangeEv => ({ ...ev(day, 2), item, dir: "좋아짐", cmp: "처음" });
const fall = (kind: "휘청" | "넘어짐", day: string, injured = false): FallEv => ({ ...ev(day, 3), kind, injured });
const meal = (day: string, amount: string | null, skip: string | null, n = 1): MealEv => ({ ...ev(day, n), amount, skip });
const elder = (id: string, more: Partial<ScoreElder>): ScoreElder => ({ id, group: "일반", start: "2025-01-01", changes: [], falls: [], neglect: [], ...more });

// 채은 17:59 예시 (모두 주의) — 이 순서가 맞아야 해요
const EXAMPLES: ScoreElder[] = [
  elder("라", { changes: [worse("식사량", "2026-12-10")] }),
  elder("타", { changes: [worse("식사량", "2026-11-25"), better("식사량", "2026-12-02"), worse("식사량", "2026-12-09")] }),
  elder("사", { falls: [fall("휘청", "2026-12-09")], changes: [worse("기분·정서", "2026-12-09")] }),
  elder("가", { changes: [worse("식사량", "2026-12-03"), worse("식사량", "2026-12-10")] }),
  elder("마", { group: "중점", changes: [worse("식사량", "2026-12-02"), worse("식사량", "2026-12-04"), worse("식사량", "2026-12-09")] }),
  elder("카", { changes: [worse("식사량", "2026-12-02"), worse("식사량", "2026-12-09"), worse("통증·질병", "2026-12-03"), worse("통증·질병", "2026-12-10"), worse("가족·사회관계", "2026-12-10")] }),
  elder("차", { changes: ["2026-11-18", "2026-11-25", "2026-12-02", "2026-12-09"].map((d) => worse("기분·정서", d)) }),
];

test("채은 예시 7명 (17:59): 점수와 순위", () => {
  const out = scoreAll(EXAMPLES, TODAY);
  assert.deepEqual(out.map((x) => [x.elderId, x.score, x.rank]), [["차", 12, 1], ["카", 10, 2], ["마", 4, 3], ["가", 4, 4], ["사", 4, 5], ["타", 2, 6], ["라", 2, 7]]);
  const r = (id: string) => out.find((x) => x.elderId === id)!.reason;
  assert.equal(r("차"), "기분·정서 4주 연속 나빠짐 (11/18부터)");
  assert.equal(r("카"), "식사량 최근 4주 중 2주 나빠짐 (12/2부터) 외 2건");
  assert.equal(r("가"), "식사량 최근 4주 중 2주 나빠짐 (12/3부터)");
  assert.equal(r("사"), "휘청거리심 (12/9) 외 1건");
  assert.equal(r("타"), "식사량 평소보다 나빠짐 (12/9부터)");
  assert.equal(r("라"), "식사량 평소보다 나빠짐 (12/10부터)");
  assert.equal(out.find((x) => x.elderId === "마")!.tags, "중점");
});

test("주의 2점 · 나쁨 4점 · 셋째 주부터 주의도 4점 · 한 주 여러 번이면 가장 나쁜 값 하나", () => {
  assert.equal(scoreElder(elder("a", { changes: [bad("통증·질병", "2026-12-09")] }), TODAY)!.score, 4);
  assert.equal(scoreElder(elder("b", { changes: [worse("통증·질병", "2026-12-08"), bad("통증·질병", "2026-12-09"), worse("통증·질병", "2026-12-10")] }), TODAY)!.score, 4);
  // 3주: 2 + 2 + 4 (셋째 주) · 첫 주가 나쁨이면 4 + 2 + 4
  assert.equal(scoreElder(elder("c", { changes: ["2026-11-25", "2026-12-02", "2026-12-09"].map((d) => worse("주거·안전", d)) }), TODAY)!.score, 8);
  assert.equal(scoreElder(elder("d", { changes: [bad("주거·안전", "2026-11-25"), worse("주거·안전", "2026-12-02"), worse("주거·안전", "2026-12-09")] }), TODAY)!.score, 10);
});

test("나빠짐인데 상태가 양호·언급 없음·없음이면 주의처럼 (18:31) · 식사량은 상태와 상관없이 2점", () => {
  for (const state of ["양호", "언급 없음", null]) assert.equal(scoreElder(elder("s", { changes: [worse("기분·정서", "2026-12-09", "처음", 1, state)] }), TODAY)!.score, 2);
  assert.equal(scoreElder(elder("m", { changes: [worse("식사량", "2026-12-09", "처음", 1, "나쁨")] }), TODAY)!.score, 2);
  assert.equal(scoreElder(elder("m3", { changes: ["2026-11-25", "2026-12-02", "2026-12-09"].map((d) => worse("식사량", d, "처음", 1, null)) }), TODAY)!.score, 8);
});

test("휘청 = 주의, 넘어짐 = 나쁨 (거동·낙상 안) · 나빠짐 줄이 없어도 나빠진 주 (18:31) · 다친 넘어짐은 빼요", () => {
  const f = scoreElder(elder("f", { falls: [fall("넘어짐", "2026-12-08")] }), TODAY)!;
  assert.deepEqual([f.score, f.reason], [4, "넘어짐 (12/8)"]);
  // 같은 주 휘청 + 넘어짐 → 넘어짐 하나 (4) · 휘청만 2주 → 2 + 2
  assert.equal(scoreElder(elder("g", { falls: [fall("휘청", "2026-12-07"), fall("넘어짐", "2026-12-09")] }), TODAY)!.score, 4);
  const two = scoreElder(elder("h", { falls: [fall("휘청", "2026-11-27"), fall("휘청", "2026-12-09")] }), TODAY)!;
  assert.deepEqual([two.score, two.reason], [4, "거동·낙상 최근 4주 중 2주 나빠짐 (11/27부터)"]);
  // 나빠짐 줄과 휘청이 같은 주면 한 주
  assert.equal(scoreElder(elder("i", { changes: [worse("거동·낙상", "2026-12-08")], falls: [fall("휘청", "2026-12-09")] }), TODAY)!.score, 2);
  assert.equal(scoreElder(elder("j", { falls: [fall("넘어짐", "2026-12-09", true)] }), TODAY), null);
});

test("좋아짐이 나오면 0부터, 이야기 없는 주는 끊지 않고, 4주보다 앞은 세지 않아요", () => {
  const cut = scoreElder(elder("x", { changes: [worse("통증·질병", "2026-11-17"), better("통증·질병", "2026-11-25"), worse("통증·질병", "2026-12-09")] }), TODAY)!;
  assert.deepEqual([cut.score, cut.reason], [2, "통증·질병 평소보다 나빠짐 (12/9부터)"]);
  const gap = scoreElder(elder("y", { changes: [worse("통증·질병", "2026-11-17"), worse("통증·질병", "2026-12-09")] }), TODAY)!;
  assert.equal(gap.score, 4); // 11/16 주, 12/7 주 = 2주
  assert.equal(scoreElder(elder("z", { changes: [worse("통증·질병", "2026-11-10")] }), TODAY), null);
});

test("식사량만 (20:59): 양 보통 + 끼니 거름 아님 + 그 기록에 식사량 나빠짐 없음이면 0부터", () => {
  const changes = [worse("식사량", "2026-11-25"), worse("식사량", "2026-12-09")];
  const score = (meals: MealEv[]) => scoreElder(elder("q", { changes, meals }), TODAY)!.score;
  assert.equal(score([]), 4);
  assert.equal(score([meal("2026-12-02", "보통", "거르지 않음")]), 2); // 0부터 → 12/9 한 주
  assert.equal(score([meal("2026-12-02", "보통", null)]), 2); // 끼니 언급 없음도 OK
  assert.equal(score([meal("2026-12-02", "보통", "거름")]), 4); // 끼니 거름 → 그대로
  assert.equal(score([meal("2026-12-02", "소량", "거르지 않음")]), 4); // 양 소량 → 그대로
  assert.equal(score([{ ...meal("2026-11-25", "보통", null), recId: changes[0].recId }]), 4); // 같은 기록에 식사량 나빠짐 → 그대로
  // 다른 항목은 식사 기록으로 끊지 않아요
  assert.equal(scoreElder(elder("o", { changes: [worse("통증·질병", "2026-11-25"), worse("통증·질병", "2026-12-09")], meals: [meal("2026-12-02", "보통", null)] }), TODAY)!.score, 4);
});

test("자기방임 의심만 있으면 0점으로 목록에 남고, 문장에 그 말을 쓰지 않아요 (18:31) · 나빠짐이 있으면 점수를 더하지 않아요", () => {
  const n = scoreElder(elder("n", { neglect: [ev("2026-12-02", 1), ev("2026-12-08", 1)] }), TODAY)!;
  assert.deepEqual([n.score, n.reason], [0, "전담복지사 확인이 필요한 기록 (12/8)"]);
  assert.ok(!n.reason.includes("자기방임"));
  const both = scoreElder(elder("nb", { neglect: [ev("2026-12-08", 1)], changes: [worse("식사량", "2026-12-09")] }), TODAY)!;
  assert.deepEqual([both.score, both.reason], [2, "식사량 평소보다 나빠짐 (12/9부터)"]);
  const out = scoreAll([elder("n", { neglect: [ev("2026-12-08", 1)] }), elder("w", { changes: [worse("식사량", "2026-12-09")] })], TODAY);
  assert.deepEqual(out.map((x) => [x.elderId, x.score]), [["w", 2], ["n", 0]]);
});

test("검사 기준에 들면 그 항목 나빠진 주는 4점 (다른 항목은 그대로)", () => {
  const sad = elder("p", { phq9: 12, changes: [worse("기분·정서", "2026-12-02"), worse("기분·정서", "2026-12-09")] });
  assert.equal(scoreElder(sad, TODAY)!.score, 8);
  assert.equal(scoreElder({ ...sad, phq9: 9 }, TODAY)!.score, 4);
  assert.equal(scoreElder({ ...sad, changes: [worse("식사량", "2026-12-09")] }, TODAY)!.score, 2);
  const mem = elder("m", { mmse: 19, age: 82, sex: "여", edu: 6, changes: [worse("기억·인지", "2026-12-09")] });
  assert.equal(mmseCut(82, "여", 6), 20);
  assert.equal(scoreElder(mem, TODAY)!.score, 4);
  assert.equal(scoreElder({ ...mem, mmse: 20 }, TODAY)!.score, 2); // 미만일 때만
  assert.equal(mmseCut(55, "남", 2), 20); // 60세 미만은 60~69 줄
});

test("같은 점수: 중점 > 가장 심한 항목 점수 > 더 나빠짐 > 항목 순서 > 먼저 시작 > 사례번호", () => {
  const out = scoreAll([
    elder("b1", { changes: [worse("기분·정서", "2026-12-09"), worse("주거·안전", "2026-12-09")] }), // 4 (2+2)
    elder("b2", { changes: [bad("기억·인지", "2026-12-09")] }), // 4 (한 항목 4)
    elder("b3", { changes: [worse("기분·정서", "2026-12-08", "더 나빠짐"), worse("통증·질병", "2026-12-08")] }), // 4, 더 나빠짐
    elder("b4", { changes: [worse("식사량", "2026-12-08"), worse("통증·질병", "2026-12-08")] }), // 4, 식사량
    elder("b5", { changes: [worse("식사량", "2026-12-07"), worse("통증·질병", "2026-12-08")] }), // 4, 식사량, 먼저 시작
    elder("b6", { group: "중점", changes: [worse("통증·질병", "2026-12-09"), worse("주거·안전", "2026-12-09")] }), // 4, 중점
  ], TODAY);
  assert.deepEqual(out.map((x) => x.elderId), ["b6", "b2", "b3", "b5", "b4", "b1"]);
});

test("새 어르신 첫 주·입원 뒤 재개한 주는 점수를 비우고 맨 아래, 재개 전 기록은 잇지 않아요", () => {
  const a = scoreAll([elder("새", { start: "2026-12-08", changes: [worse("식사량", "2026-12-09")] }), elder("라", { changes: [worse("식사량", "2026-12-10")] })], TODAY);
  assert.deepEqual(a.map((x) => [x.elderId, x.score, x.tags]), [["라", 2, ""], ["새", null, "새"]]);
  const r = elder("r", { resumed: "2026-12-08", changes: [worse("식사량", "2026-11-24"), worse("식사량", "2026-12-09")] });
  assert.deepEqual([scoreElder(r, TODAY)!.score, scoreElder(r, TODAY)!.reason], [null, "식사량 평소보다 나빠짐 (12/9부터)"]);
  assert.equal(scoreElder({ ...r, resumed: "2026-12-01" }, TODAY)!.score, 2);
});

test("식사량 이유에는 평소를 붙이고, 근거는 그 이유의 가장 최근 기록", () => {
  const u = scoreElder(elder("u", { usual: "하루 세 끼", changes: [worse("식사량", "2026-12-01"), worse("식사량", "2026-12-09")] }), TODAY)!;
  assert.equal(u.reason, "식사량 최근 4주 중 2주 나빠짐 (12/1부터, 평소: 하루 세 끼)");
  assert.match(u.evidence, /^근거: 12\/9 방문 "/);
  const long = scoreElder(elder("v", { usual: "경로당에 주 1~2회 나감, 하루 세 끼를 든든히 드심, 약을 거르지 않음", changes: [worse("식사량", "2026-12-09")] }), TODAY)!;
  assert.equal(long.reason, "식사량 평소보다 나빠짐 (12/9부터, 평소: 하루 세 끼를 든든히 드심)");
});

test("이어진 나빠짐: 점수와 같은 주 세기로 2주 이상인 항목 모두, 주가 긴 것부터 (채은 12/14)", () => {
  const e = elder("s", { changes: [
    worse("기억·인지", "2026-12-01"), worse("기억·인지", "2026-12-08"), // 2주
    worse("거동·낙상", "2026-11-17"), worse("거동·낙상", "2026-11-24"), worse("거동·낙상", "2026-12-09"), // 3주
    worse("식사량", "2026-12-09"), // 1주 → 빼요
    worse("통증·질병", "2026-11-17"), better("통증·질병", "2026-11-25"), worse("통증·질병", "2026-12-02"), worse("통증·질병", "2026-12-09"), // 좋아짐 뒤 2주
  ] });
  assert.deepEqual(worseStreaks(e, TODAY), [
    { 항목: "거동·낙상", 주: 3, 시작: "2026-11-17" },
    { 항목: "기억·인지", 주: 2, 시작: "2026-12-01" },
    { 항목: "통증·질병", 주: 2, 시작: "2026-12-02" },
  ]);
  assert.equal(SCORE.streakMin, 2);
});

test("이어진 나빠짐: 없으면 빈 목록, 점수가 비는 첫 주 분·목록에 없는 분도 셀 수 있어요", () => {
  assert.deepEqual(worseStreaks(elder("x", { changes: [worse("식사량", "2026-12-09")] }), TODAY), []);
  assert.deepEqual(worseStreaks(elder("y", {}), TODAY), []);
  assert.deepEqual(worseStreaks(elder("z", { changes: [worse("식사량", "2026-11-03"), worse("식사량", "2026-11-10")] }), TODAY), []); // 4주보다 앞
  const first = elder("a", { start: "2026-12-08", changes: [worse("식사량", "2026-12-01"), worse("식사량", "2026-12-09")] });
  assert.equal(scoreElder(first, TODAY)!.score, null);
  assert.deepEqual(worseStreaks(first, TODAY), [{ 항목: "식사량", 주: 2, 시작: "2026-12-01" }]);
});

test("자기방임 의심 신호: 최근 4주 것만 날짜 순서로, 비교한 기록 날짜 목록·술약 (채은 12/14)", () => {
  const ng = (day: string, compared: string | null, drink: boolean) => ({ ...ev(day, 1), quote: `${day} 원문`, compared, drink });
  assert.deepEqual(neglectSignals([ng("2026-12-08", "2026-11-24;2026-12-01", true), ng("2026-11-10", null, false), ng("2026-12-02", null, false)], TODAY), [
    { 날짜: "2026-12-02", 근거: "2026-12-02 원문", 비교한_기록: [], 술약: false },
    { 날짜: "2026-12-08", 근거: "2026-12-08 원문", 비교한_기록: ["2026-11-24", "2026-12-01"], 술약: true },
  ]); // 11/10은 4주(11/17 주부터)보다 앞이라 빼요
  assert.deepEqual(neglectSignals([], TODAY), []);
});
