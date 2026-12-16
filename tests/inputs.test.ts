// 시간 칸과 날짜 읽기 시험 (2026-12-16 오류 고침)
import assert from "node:assert/strict";
import { test } from "node:test";
import { daysSince } from "../lib/mock.ts";

test("6달 뒤 날짜는 내년으로 읽어요 (12월에 보는 6/11)", () => {
  assert.ok(daysSince("6/11") < 0);
  assert.ok(daysSince("7/1") > 0);
});
