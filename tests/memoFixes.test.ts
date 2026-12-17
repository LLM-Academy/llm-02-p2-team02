// 반 공기 = 소량, 소요시간 계산 시험 (2026-12-16 오류 고침)
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { minutesIn, minutesOf } from "../lib/records.ts";
import { isHalf, validate } from "../lib/validate.ts";

const tags = JSON.parse(readFileSync(new URL("../config/tags.json", import.meta.url), "utf8"));
const meal = (memo: string, 값 = "보통") =>
  validate({ 식사량: [{ 칸: "양", 값, 근거: memo }, { 칸: "끼니", 값: "거르지 않음", 근거: memo }] }, memo, tags).result.식사량;

test("절반쯤 드셨으면 AI가 보통이라고 해도 소량이에요", () => {
  assert.equal(meal("점심은 밥을 반 공기만 드셨고").양.값, "소량");
  assert.equal(meal("밥을 반 그릇쯤 드셨대요").양.값, "소량");
});
test("다 드셨거나 평소만큼 드신 것은 보통 그대로예요", () => {
  assert.equal(meal("아침 밥 한 그릇 다 드셨대요").양.값, "보통");
  assert.equal(meal("평소처럼 밥 반 공기 드셨대요").양.값, "보통");
  assert.equal(isHalf("반찬도 잘 드셨어요"), false);
  assert.equal(isHalf("밥을 반 공기 더 드셨어요"), false);
});
test("소요시간을 안 보내도 시작·종료시간으로 계산해요", () => {
  assert.equal(minutesOf("10:00", "10:40"), 40);
  assert.equal(minutesOf("10:40", "10:00"), null);
  assert.equal(minutesOf("", "10:00"), null);
});
test("비슷한 말을 헷갈리지 않아요", () => {
  for (const half of ["오늘 점심 반 공기만 드셨어요", "평소의 절반쯤 드셨어요", "평소보다 적게 반 그릇 드심", "더 드시라 해도 반만 드셨어요", "죽 반 접시 드셨어요", "다시 반 공기만 드셨어요"]) assert.equal(isHalf(half), true, half);
  for (const no of ["10시 반쯤 식사하셨어요", "열두 시 반쯤 드셨어요", "한 공기 반쯤 드셨어요", "절반 이상 드셨어요", "반 그릇 더 달라고 하셨어요", "늘 반 공기 드세요", "원래 반 공기 드시는 분이에요"]) assert.equal(isHalf(no), false, no);
});
test("소요시간 글을 분으로 읽어요", () => {
  assert.equal(minutesIn("1시간 30분"), 90);
  assert.equal(minutesIn("40분"), 40);
  assert.equal(minutesIn(""), null);
  assert.equal(minutesOf("9:30", "10:00"), 30);
});
