// 오늘의 목록 점수 시험 (채은 점수표 6절 예시 · 오늘 = 2026-12-10, 지어낸 어르신)
// 실행: node --test tests/ranking.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { SCORE, neglectSignals, scoreAll, scoreElder, worseStreaks, mmseCut, type ChangeEv, type FallEv, type ScoreElder } from "../lib/server/score.ts";

const TODAY = "2026-12-10";
const ev = (day: string, n: number) => ({ day, saved: `${day}T0${n}:00:00Z`, recId: `R-${day}-${n}`, way: "방문" as const, quote: `${day} 메모` });
const worse = (item: string, day: string, cmp = "처음", n = 1): ChangeEv => ({ ...ev(day, n), item, dir: "나빠짐", cmp });
const better = (item: string, day: string): ChangeEv => ({ ...ev(day, 2), item, dir: "좋아짐", cmp: "처음" });
const fall = (kind: "휘청" | "넘어짐", day: string, injured = false): FallEv => ({ ...ev(day, 3), kind, injured });
const elder = (id: string, more: Partial<ScoreElder>): ScoreElder => ({ id, group: "일반", start: "2025-01-01", changes: [], falls: [], neglect: [], ...more });

const EXAMPLES: ScoreElder[] = [
  elder("가", { changes: [worse("식사량", "2026-12-03"), worse("식사량", "2026-12-10")] }),
  elder("라", { changes: [worse("식사량", "2026-12-10")] }),
  elder("마", { group: "중점", changes: [worse("식사량", "2026-12-02"), worse("식사량", "2026-12-04"), worse("식사량", "2026-12-09")] }),
  elder("사", { falls: [fall("휘청", "2026-12-09")], changes: [worse("기분·정서", "2026-12-09")] }),
  elder("아", { start: "2026-12-08", changes: [worse("식사량", "2026-12-09")] }),
];

test("점수표 6절 예시 5명: 점수와 순위", () => {
  const out = scoreAll(EXAMPLES, TODAY);
  assert.deepEqual(out.map((x) => [x.elderId, x.score, x.rank]), [["마", 9, 1], ["가", 9, 2], ["사", 6, 3], ["라", 3, 4], ["아", null, 5]]);
  assert.equal(out.find((x) => x.elderId === "사")!.reason, "휘청거리심 (12/9) 외 1건");
  assert.equal(out.find((x) => x.elderId === "아")!.tags, "새");
  assert.equal(out.find((x) => x.elderId === "마")!.tags, "중점");
  assert.equal(out.find((x) => x.elderId === "가")!.reason, "식사량 2주 연속 나빠짐 (12/3부터)");
  assert.equal(out.find((x) => x.elderId === "라")!.reason, "식사량 평소보다 나빠짐 (12/10부터)");
});

test("좋아짐이 나오면 0으로 돌아가고, 이야기 없는 주는 끊지 않아요", () => {
  const cut = scoreElder(elder("x", { changes: [worse("식사량", "2026-11-17"), better("식사량", "2026-11-25"), worse("식사량", "2026-12-09")] }), TODAY)!;
  assert.equal(cut.score, 3);
  const gap = scoreElder(elder("y", { changes: [worse("식사량", "2026-11-17"), worse("식사량", "2026-12-09")] }), TODAY)!;
  assert.equal(gap.score, 9); // 11/17 주, 12/7 주 = 2주 (사이 2주는 이야기 없음)
  assert.equal(gap.reason, "식사량 2주 연속 나빠짐 (11/17부터)");
});

test("4주보다 앞 기록은 세지 않고, 4주 이어지면 ×5", () => {
  const four = scoreElder(elder("z", { changes: ["2026-11-10", "2026-11-17", "2026-11-24", "2026-12-01", "2026-12-08"].map((d) => worse("거동·낙상", d)) }), TODAY)!;
  assert.equal(four.score, 15);
  const two = scoreElder(elder("w", { changes: [worse("통증·질병", "2026-12-01"), worse("통증·질병", "2026-12-08")] }), TODAY)!;
  assert.equal(two.score, 6); // 기본 2점 × 3
});

test("휘청·넘어짐은 한 번마다, 다친 넘어짐은 빼요", () => {
  const f = scoreElder(elder("f", { falls: [fall("넘어짐", "2026-12-01"), fall("넘어짐", "2026-12-08"), fall("넘어짐", "2026-12-09", true), fall("휘청", "2026-12-02")] }), TODAY)!;
  assert.equal(f.score, 6 * 2 + 3);
  assert.equal(f.reason, "4주 안 넘어짐 2번 외 1건");
  assert.equal(scoreElder(elder("g", { falls: [fall("넘어짐", "2026-12-08", true)] }), TODAY), null);
});

test("자기방임 의심은 한 번만, 문장에 그 말을 쓰지 않아요", () => {
  const n = scoreElder(elder("n", { neglect: [ev("2026-12-02", 1), ev("2026-12-08", 1)] }), TODAY)!;
  assert.equal(n.score, 6);
  assert.equal(n.reason, "전담복지사 확인이 필요한 기록 (12/8)");
  assert.ok(!n.reason.includes("자기방임"));
});

test("검사: 같은 항목 나빠짐이 이어질 때만 +6, 이유 문장에는 안 써요", () => {
  const sad = elder("p", { phq9: 12, changes: [worse("기분·정서", "2026-12-09")] });
  assert.equal(scoreElder(sad, TODAY)!.score, 3 + 6);
  assert.equal(scoreElder(sad, TODAY)!.reason, "기분·정서 평소보다 나빠짐 (12/9부터)");
  assert.equal(scoreElder({ ...sad, phq9: null }, TODAY)!.score, 3);
  assert.equal(scoreElder({ ...sad, changes: [worse("식사량", "2026-12-09")] }, TODAY)!.score, 3);
  const mem = elder("m", { mmse: 19, age: 82, sex: "여", edu: 6, changes: [worse("기억·인지", "2026-12-09")] });
  assert.equal(mmseCut(82, "여", 6), 20);
  assert.equal(scoreElder(mem, TODAY)!.score, 3 + 6);
  assert.equal(scoreElder({ ...mem, mmse: 20 }, TODAY)!.score, 3); // 미만일 때만
  assert.equal(mmseCut(55, "남", 2), 20); // 60세 미만은 60~69 줄
});

test("같은 점수: 중점 > 더 나빠짐 > 항목 순서 > 먼저 나온 신호", () => {
  const out = scoreAll([
    elder("b1", { changes: [worse("기분·정서", "2026-12-09")] }),
    elder("b2", { changes: [worse("식사량", "2026-12-09")] }),
    elder("b3", { changes: [worse("기억·인지", "2026-12-08", "더 나빠짐")] }),
    elder("b4", { changes: [worse("식사량", "2026-12-08")] }),
  ], TODAY);
  assert.deepEqual(out.map((x) => x.elderId), ["b3", "b4", "b2", "b1"]);
});

test("입원 뒤 재개: 재개 전 기록은 잇지 않고, 재개한 주는 점수를 비워요", () => {
  const r = elder("r", { resumed: "2026-12-08", changes: [worse("식사량", "2026-11-24"), worse("식사량", "2026-12-09")] });
  const s = scoreElder(r, TODAY)!;
  assert.equal(s.score, null);
  assert.equal(s.reason, "식사량 평소보다 나빠짐 (12/9부터)");
  assert.equal(scoreElder({ ...r, resumed: "2026-12-01" }, TODAY)!.score, 3);
});

test("식사량 이유에는 평소를 붙여요", () => {
  const u = scoreElder(elder("u", { usual: "하루 세 끼", changes: [worse("식사량", "2026-12-01"), worse("식사량", "2026-12-09")] }), TODAY)!;
  assert.equal(u.reason, "식사량 2주 연속 나빠짐 (12/1부터, 평소: 하루 세 끼)");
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
