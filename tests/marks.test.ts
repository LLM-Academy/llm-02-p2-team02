// 어르신 상세에 보내는 실제 태그 근거 (재훈 12/15, 지어낸 기록)
import assert from "node:assert/strict";
import { test } from "node:test";
import { NEGLECT_ITEM, elderMarks } from "../lib/server/marks.ts";

const ev = (recId: string, quote = `${recId} 근거`) => ({ day: "2026-12-10", saved: "2026-12-10T01:00:00Z", recId, way: "방문" as const, quote });

test("태그를 화면 기록 순서에 맞추고, 화면에 없는 기록의 태그는 빼요", () => {
  const out = elderMarks(["R2", "R3"], { changes: [{ ...ev("R3"), item: "통증·질병", dir: "나빠짐", cmp: "더 나빠짐" }, { ...ev("R1"), item: "식사량", dir: "나빠짐", cmp: null }], falls: [], neglect: [], oks: [{ ...ev("R2"), item: "기분·정서" }] });
  assert.deepEqual(out.map((m) => [m.rec, m.item, m.dir, m.extra]), [[0, "기분·정서", "괜찮음", []], [1, "통증·질병", "나빠짐", ["더"]]]);
});

test("휘청은 같은 기록의 거동·낙상 줄에 붙고, 없으면 새 줄로", () => {
  const fall = { ...ev("R1"), kind: "휘청" as const, injured: false };
  const with1 = elderMarks(["R1"], { changes: [{ ...ev("R1"), item: "거동·낙상", dir: "나빠짐", cmp: null }], falls: [fall], neglect: [] });
  assert.deepEqual(with1.map((m) => m.extra), [["휘청"]]);
  assert.deepEqual(elderMarks(["R1"], { changes: [], falls: [fall], neglect: [] }).map((m) => [m.item, m.extra]), [["거동·낙상", ["휘청"]]]);
});

test("자기방임 의심은 확인 표시만 해요 · 나빠짐인 항목에는 괜찮음을 겹쳐 넣지 않아요", () => {
  const n = { ...ev("R1"), compared: null, drink: false };
  assert.deepEqual(elderMarks(["R1"], { changes: [], falls: [], neglect: [n] }).map((m) => [m.item, m.extra]), [[NEGLECT_ITEM, ["확인"]]]);
  const both = elderMarks(["R1"], { changes: [{ ...ev("R1"), item: "식사량", dir: "나빠짐", cmp: null }], falls: [], neglect: [n], oks: [{ ...ev("R1"), item: "식사량" }] });
  assert.deepEqual(both.map((m) => [m.item, m.dir, m.extra]), [["식사량", "나빠짐", ["확인"]]]);
});
