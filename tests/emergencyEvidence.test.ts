// 긴급 카드 "함께 볼 기록" 시험 (2026-12-16 · 지어낸 예시)
import assert from "node:assert/strict";
import { test } from "node:test";
import { EVIDENCE_MARK, splitEvidence } from "../lib/emergencyEvidence.ts";

test("표시 줄이 없으면 메모 그대로", () => {
  assert.deepEqual(splitEvidence("문을 안 여심. \"가세요\" 하심."), { text: "문을 안 여심. \"가세요\" 하심.", evidence: [] });
  assert.deepEqual(splitEvidence(null), { text: "", evidence: [] });
});
test("표시 줄 뒤는 한 줄에 하나씩 근거로", () => {
  assert.deepEqual(splitEvidence(`오늘 메모.\n${EVIDENCE_MARK}\n11/1 방문 · "가"\n\n11/8 전화 · "나"`), { text: "오늘 메모.", evidence: ['11/1 방문 · "가"', '11/8 전화 · "나"'] });
});
