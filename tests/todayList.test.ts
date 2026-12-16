// 예시 모드 오늘의 목록: 혜림이 준 표(2026-12-16)와 순위·점수·이유가 똑같은지, 화면 근거가 메모 원문에 있는지 봐요
import assert from "node:assert/strict";
import test from "node:test";
import { itemMarks, mockReset, mockSaveRecord, mockTryMemo, loadDB, nameOf, seedDashboard, worseWeeks } from "../lib/mock.ts";
import { TODAY_LIST } from "../lib/todayList.ts";

const db = seedDashboard();

test("오늘의 목록 15명의 순위·점수·이유가 표와 같아요", () => {
  assert.deepEqual(db.today.map((x) => [x.rank, nameOf(x.elderId), x.score, x.reason]), TODAY_LIST.map((x, i) => [i + 1, `${x.name} 어르신`, x.score, x.reason]));
});

test("이유의 '외 n건'과 상세 화면 '함께 볼 변화' 수가 같아요", () => {
  for (const x of db.today) {
    const others = Object.keys(worseWeeks(db.elders.find((e) => e.id === x.elderId)!)).filter((k) => k !== x.item);
    assert.equal(others.length, Number(x.reason.match(/ 외 (\d+)건$/)?.[1] ?? 0), `${nameOf(x.elderId)} ${others.join(", ")}`);
  }
});

test("근거로 칠하는 말은 모두 그 메모의 원문이에요", () => {
  for (const x of db.today) for (const m of itemMarks(db.elders.find((e) => e.id === x.elderId)!)) assert.ok(m.r.text.includes(m.quote));
});

test("새 메모: 표에 없던 분은 나빠진 기록이 들어올 때만 올라오고, 표에 있는 분의 점수는 줄지 않아요", () => {
  const kept = new Map<string, string>();
  Object.assign(globalThis, { window: globalThis, localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) } });
  mockReset();
  const save = (elderId: string, meal: "소량" | "보통") => mockSaveRecord({ elderId, way: "방문", text: meal === "소량" ? "밥을 두어 숟갈만 드심." : "밥 한 그릇 드심.", tags: { meal, state: "", change: "", check: "" }, reason: null, emergency: null } as Parameters<typeof mockSaveRecord>[0]);
  const ranks = () => loadDB().today.map((x) => x.elderId);
  save("E-001", "보통"); assert.equal(ranks().length, 15); // 배끝분
  save("E-001", "소량"); assert.equal(ranks().length, 16); assert.ok(ranks().includes("E-001"));
  const before = loadDB().today.find((x) => x.elderId === "E-232")!;
  mockTryMemo("E-232", "worse");
  const after = loadDB().today.find((x) => x.elderId === "E-232")!;
  assert.equal(after.rank, 1); assert.ok(after.score! >= before.score!); assert.match(after.reason, /^식사량 4주 연속 나빠짐/); // 식사가 4주째 나빠져서 이유도 식사로 바뀌어요
});