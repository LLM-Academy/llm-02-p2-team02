// "오래 이어진 분" 줄 시험 (채은 점수표 4절 · 2026-12-16 · 지어낸 예시)
import assert from "node:assert/strict";
import { test } from "node:test";
import { longRunners } from "../lib/longRunners.ts";

const S: Record<string, { 항목: string; 주: number }[]> = {
  A: [{ 항목: "식사량", 주: 4 }], C: [{ 항목: "기분·정서", 주: 4 }, { 항목: "식사량", 주: 2 }], D: [{ 항목: "식사량", 주: 3 }],
  E: [{ 항목: "통증·질병", 주: 4 }], F: [{ 항목: "거동·낙상", 주: 4 }, { 항목: "식사량", 주: 4 }], G: [{ 항목: "식사량", 주: 4 }],
};
const of = (id: string) => S[id] ?? [];

test("첫 화면 밖에서 4주 연속인 분만, 순위 순서대로 최대 3명", () => {
  assert.deepEqual(longRunners(["A", "B", "C", "D", "E", "F", "G"], 2, of), [{ id: "C", items: ["기분·정서"] }, { id: "E", items: ["통증·질병"] }, { id: "F", items: ["거동·낙상", "식사량"] }]);
});
test("[확인함]·[이번 주 제외]로 빠진 분은 받은 순위에 없어서 안 나와요. 앞이 빠지면 첫 화면으로 올라온 분도 빼요", () => {
  assert.deepEqual(longRunners(["B", "C", "D", "E"], 2, of).map((x) => x.id), ["E"]);
});
test("없으면 빈 줄 (화면은 숨겨요)", () => {
  assert.deepEqual(longRunners(["A", "B", "D"], 2, of), []);
  assert.deepEqual(longRunners([], 8, of), []);
});
