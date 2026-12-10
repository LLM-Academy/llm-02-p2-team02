/* eslint-disable @typescript-eslint/no-explicit-any -- 시험에서는 저장 모양을 자유롭게 들여다봐요 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { toRecord } from "../lib/records.ts";
import { itemNames, type TagConfig } from "../lib/tags.ts";
import { validate } from "../lib/validate.ts";

const tags: TagConfig = JSON.parse(readFileSync(new URL("../config/tags.json", import.meta.url), "utf8"));
const base = { 기록번호: "x", 사례번호: "E-001", 방문일: "2026-12-15", 생활지원사: "W-01", 태그_버전: "3판" };

test("저장 모양: 낙상 칸은 태그 문서 7절처럼 거동·낙상 바로 아래에", () => {
  const { result } = validate({}, "메모", tags);
  const saved = toRecord(base, "메모", result, []) as any;
  assert.deepEqual(saved.상태["거동·낙상"], { 값: "언급 없음", 낙상: { 값: "언급 없음" } });
});

test("저장 모양: 사람이 '긴급 아님'으로 확인한 것을 남긴다", () => {
  const { result } = validate({}, "메모", tags);
  assert.deepEqual((toRecord(base, "메모", result, ["사고(부상·입원)"]) as any).긴급_아님_확인, ["사고(부상·입원)"]);
});

test("긴급 종류마다 어느 항목에 남길지 정해져 있다", () => {
  for (const u of tags.체크해야_할_점.긴급) assert.ok(itemNames(tags).includes(u.항목), u.값);
});
