// 긴급 순서 시험 (2026-12-16 · 지어낸 예시)
import assert from "node:assert/strict";
import { test } from "node:test";
import { countTypes, sortEmergencies, splitTypes } from "../lib/emergencyOrder.ts";

const since = (md: string) => 15 - Number(md.split("/")[1]); // 오늘 = 12/15
const em = (type: string, at: string) => ({ type, at });

test("생명이 위험할 수 있는 종류 먼저, 그다음 기한이 오래 지난 순", () => {
  const list = [em("서비스 거부", "12/15 11:00"), em("사고(부상·입원)", "12/9 16:10"), em("자살 관련 표현", "12/14 10:00"), em("급격한 건강악화", "12/12 09:00"), em("학대 의심", "12/10 08:00")];
  assert.deepEqual(sortEmergencies(list, since).map((x) => x.type), ["급격한 건강악화", "자살 관련 표현", "사고(부상·입원)", "학대 의심", "서비스 거부"]);
  assert.equal(list[0].type, "서비스 거부"); // 받은 목록은 건드리지 않아요
});
test("같은 날이면 먼저 들어온 시각부터", () => {
  assert.deepEqual(sortEmergencies([em("실종", "12/15 14:00"), em("재난", "12/15 09:05")], since).map((x) => x.at), ["12/15 09:05", "12/15 14:00"]);
});
test("종류별 건수", () => {
  assert.equal(countTypes([em("학대 의심", "12/1 1:00"), em("사망", "12/1 1:00"), em("학대 의심", "12/2 1:00")]), "학대 의심 2 · 사망 1");
  assert.equal(countTypes([]), "");
});

test("종류가 여러 개면 모두 남기고, 생명이 위험한 종류를 앞에", () => {
  assert.deepEqual(splitTypes("사고(부상·입원);급격한 건강악화"), { type: "급격한 건강악화", also: ["사고(부상·입원)"] });
  assert.deepEqual(splitTypes("학대 의심"), { type: "학대 의심" });
  assert.deepEqual(splitTypes("서비스 거부; 서비스 거부"), { type: "서비스 거부" });
});
