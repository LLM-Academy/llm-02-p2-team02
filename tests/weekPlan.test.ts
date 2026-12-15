// 생활지원사 첫 화면 "이번 주" 안부확인 횟수 (제공계획 → Elder.weekPlan)
import assert from "node:assert/strict";
import { test } from "node:test";
import { weekPlans } from "../lib/weekPlan.ts";

test("제공계획 방문·전화 안부확인 횟수 → { 방문, 전화 } · 한 줄만 있으면 없는 쪽 0 · 줄이 없으면 없음(null)", () => {
  const plans = weekPlans([
    { 사례번호: "E-001", 소분류: "방문 안부확인", 횟수: 1 }, { 사례번호: "E-001", 소분류: "전화 안부확인", 횟수: 2 },
    { 사례번호: "E-002", 소분류: "방문 안부확인", 횟수: 2 }, { 사례번호: "E-002", 소분류: "전화 안부확인", 횟수: 1 },
    { 사례번호: "E-003", 소분류: "전화 안부확인", 횟수: 2 },
    { 사례번호: "E-004", 소분류: "생활교육", 횟수: 3 }, // 다른 소분류는 안 봐요
    { 사례번호: "E-005", 소분류: "방문 안부확인", 횟수: null },
  ]);
  assert.deepEqual(plans.get("E-001"), { 방문: 1, 전화: 2 });
  assert.deepEqual(plans.get("E-002"), { 방문: 2, 전화: 1 });
  assert.deepEqual(plans.get("E-003"), { 방문: 0, 전화: 2 });
  assert.equal(plans.get("E-004") ?? null, null);
  assert.deepEqual(plans.get("E-005"), { 방문: 0, 전화: 0 });
});
