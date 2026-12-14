import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compareWithPast, reasonsToAsk, type Past } from "../lib/compare.ts";
import type { Change, Check, TagConfig } from "../lib/tags.ts";
import { validate } from "../lib/validate.ts";
import { isMissedFor, opening, safetyResult, stripOpening, workLog } from "../lib/worklog.ts";

const tags: TagConfig = JSON.parse(readFileSync(new URL("../config/tags.json", import.meta.url), "utf8"));
const blank = validate({}, "메모", tags).result;
const urgentRow: Check = { 항목: "기타", 할_일: "보고", 누가: "전담복지사 보고", 긴급: ["사고(부상·입원)"], 직접_표시: [], 신호: "", 비교한_기록: "", 소식: "", 근거: "" };
const with_ = (통화_상대: string, urgent = false) => ({ ...blank, 통화_상대, 체크해야_할_점: urgent ? [urgentRow] : [] });

test("시작말: 방식과 통화 상대를 보고 프로그램이 붙인다", () => {
  assert.equal(opening("방문", with_("본인")), "안부 확인.");
  assert.equal(opening("방문", with_("보호자")), "안부 확인."); // 방문해서 보호자만 만나도 방문 시작말이에요
  assert.equal(opening("전화", with_("본인")), "전화 안부 확인.");
  assert.equal(opening("전화", with_("보호자")), "전화 안부 확인(보호자 통화).");
  assert.equal(opening("전화", with_("병원")), "전화 안부 확인(병원 통화).");
});

test("시작말: 긴급이 있으면 '긴급.'을 붙이고, 연락이 안 됐으면 정해진 문장", () => {
  assert.equal(opening("방문", with_("본인", true)), "안부 확인. 긴급.");
  assert.equal(opening("전화", with_("병원", true)), "전화 안부 확인(병원 통화). 긴급.");
  assert.equal(opening("전화", with_("연락 안 됨")), "전화 안부 확인 시도. 받지 않음.");
  assert.equal(opening("전화", with_("연락 안 됨"), true), "전화 안부 확인 재시도. 받지 않음.");
  assert.equal(opening("방문", with_("연락 안 됨")), "방문 안부 확인 시도. 부재.");
});

test("업무내용: AI가 쓴 시작말은 떼고, 프로그램 시작말 뒤에 사실을 이어 쓴다", () => {
  assert.equal(stripOpening("안부 확인. 식사 양호."), "식사 양호.");
  assert.equal(stripOpening("전화 안부 확인(보호자 통화). 긴급. 입원 중."), "입원 중.");
  assert.equal(stripOpening("식사 양호."), "식사 양호.");
  assert.equal(workLog("전화", { ...with_("보호자"), 업무내용: "안부 확인. 한 달 더 입원하신다고 함." }), "전화 안부 확인(보호자 통화). 한 달 더 입원하신다고 함.");
  assert.equal(workLog("방문", { ...with_("본인"), 업무내용: "" }), "안부 확인.");
  // AI 답을 검사할 때도 시작말을 떼요
  assert.equal(validate({ 업무내용: "안부 확인. 식사 양호." }, "메모", tags).result.업무내용, "식사 양호.");
});

test("안전확인 결과와 [못 만났어요] 값은 방식에 맞아야 한다", () => {
  assert.equal(safetyResult("전화", "본인"), "연결됨");
  assert.equal(safetyResult("전화", "연락 안 됨"), "전화 안 받음");
  assert.equal(safetyResult("방문", "연락 안 됨"), "방문했는데 안 계심");
  assert.ok(isMissedFor("전화", "전화 안 받음") && isMissedFor("전화", "장기부재") && isMissedFor("방문", "방문했는데 안 계심"));
  assert.ok(!isMissedFor("방문", "전화 안 받음") && !isMissedFor("전화", "방문했는데 안 계심") && !isMissedFor("전화", "연결됨"));
});

const row = (항목: string, more: Partial<Change> = {}): Change => ({ 항목, 방향: "나빠짐", 지난_방문과_비교: "", 내용: `${항목} 내용`, 근거: "", 이유: ["모름"], 이유_원문: "", ...more });

test("이유 묻기: 이유가 없는 나빠진 항목은 모두 묻고, 순서는 나쁨 → 처음 → 식사량", () => {
  const result = { ...blank, 상태: { ...blank.상태, "통증·질병": { 값: "나쁨" } },
    변화한_점: [row("식사량", { 지난_방문과_비교: "그대로" }), row("기분·정서", { 지난_방문과_비교: "처음" }), row("통증·질병", { 지난_방문과_비교: "그대로" }),
      row("가족·사회관계", { 이유: ["날씨 때문이래요"], 이유_원문: "추워서" }), row("주거·안전", { 방향: "좋아짐" })] };
  const asks = reasonsToAsk(result, tags);
  assert.deepEqual(asks.map((a) => [a.항목, a.종류]), [["통증·질병", "이유"], ["기분·정서", "이유"], ["식사량", "이유"]]);
  assert.ok(asks[2].버튼.includes("입맛이 없대요") && asks[2].버튼.includes("모름") && !asks[2].버튼.includes("기타"));
  assert.deepEqual(asks[2].한마디_더, ["아프대요", "돈이 부족해 보여요"]);
  assert.deepEqual(reasonsToAsk(blank, tags), []);
});

test("이유 묻기: 지난 이유를 이어 쓴 항목은 '이번에도 같나요?'로 확인만 한다", () => {
  const past: Past[] = [{ 방문일: "2026-12-01", 방식: "방문", 변화한_점: [row("식사량", { 이유: ["씹기 힘들대요"], 이유_원문: "씹는 게 귀찮다고" })] }];
  const now = compareWithPast({ ...blank, 변화한_점: [row("식사량", { 지난_방문과_비교: "그대로" }), row("기분·정서")] }, past, "전화", tags);
  const asks = reasonsToAsk(now, tags);
  const meal = asks.find((a) => a.항목 === "식사량")!;
  assert.equal(meal.종류, "같나요");
  assert.equal(meal.질문, "지난번엔 '씹기 힘들대요'였어요. 이번에도 같나요?");
  assert.deepEqual([meal.지난_이유, meal.지난_이유_원문], [["씹기 힘들대요"], "씹는 게 귀찮다고"]);
  assert.equal(asks.find((a) => a.항목 === "기분·정서")!.종류, "이유");
  // 메모에 새 이유가 있으면 묻지 않아요
  const told = compareWithPast({ ...blank, 변화한_점: [row("식사량", { 지난_방문과_비교: "그대로", 이유: ["아프대요"], 이유_원문: "잇몸이 아프대요" })] }, past, "전화", tags);
  assert.deepEqual(reasonsToAsk(told, tags), []);
});
