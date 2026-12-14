/* eslint-disable @typescript-eslint/no-explicit-any -- 시험에서는 저장 모양을 자유롭게 들여다봐요 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildFieldPrompt, buildFieldSchema, cleanFields, duration, fillFields, pickFields, type FieldConfig, type FieldDef } from "../lib/fields.ts";
import { buildPrompt, buildSchema } from "../lib/prompt.ts";

const read = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const config: FieldConfig = read("../config/fields.json");
const tags = read("../config/tags.json");
const memo = "어제저녁에 화장실에서 넘어지셨대요. 오른쪽 손목이 부어 있고 아프다고 하십니다.";

// 시험용 칸
const defs: FieldDef[] = [
  { 이름: "상담기록", 종류: "긴글", AI: "몸 이야기" },
  { 이름: "고려사항", 종류: "여러개", 보기: ["치아", "청력", "자살사고·시도"], 필요낱말: { "자살사고·시도": ["죽고 싶"] }, AI: "해당하는 것" },
  { 이름: "시작시간", 종류: "시각", AI: "방문을 시작한 시각" },
  { 이름: "종료시간", 종류: "시각", AI: "방문을 마친 시각" },
  { 이름: "소요시간", 종류: "글", 자동: "소요시간" },
];
const fill = (칸: unknown, text = memo) => fillFields(defs, { 업무일지_칸: 칸 }, { memo: text });

test("태그에 없는 칸은 AI가 쓴 글로 채우고, 말하지 않은 칸은 비워 둔다", () => {
  const { fields: f } = fill([{ 이름: "상담기록", 글: ["화장실에서 넘어짐.", " ", "손목 통증 호소."], 고른것: [], 근거: "오른쪽 손목이 부어 있고 아프다고 하십니다" }]);
  assert.deepEqual(f.상담기록, { 값: "화장실에서 넘어짐.\n손목 통증 호소.", 출처: "AI", 근거: "오른쪽 손목이 부어 있고 아프다고 하십니다" });
  assert.deepEqual(f.시작시간, { 값: "", 출처: "" });
  assert.deepEqual(f.고려사항, { 값: [], 출처: "" });
});

test("글의 근거가 메모에 없으면 '확인 필요'", () => {
  const { fields: f } = fill([{ 이름: "상담기록", 글: "병원에 모시고 감.", 고른것: [], 근거: "병원에 다녀왔습니다" }]);
  assert.equal(f.상담기록.확인필요, true);
});

test("근거로 떨어진 문장을 이어 붙였어도 모두 메모에 있으면 봐준다", () => {
  const text = "죽을 드셨어요. 텔레비전을 보셨어요. 약이 그대로 남아 있었어요.";
  const run = (근거: string) => fill([{ 이름: "상담기록", 글: ["죽을 드시고 약이 남음."], 고른것: [], 근거 }], text).fields.상담기록.확인필요;
  assert.equal(run("죽을 드셨어요. 약이 그대로 남아 있었어요."), undefined);
  assert.equal(run("죽을 드셨어요. 약을 버리셨어요."), true);
});

test("너무 짧은 근거는 근거로 치지 않는다", () => {
  const { fields: f } = fill([{ 이름: "상담기록", 글: "병원에 모시고 감.", 고른것: [], 근거: "요" }]);
  assert.equal(f.상담기록.확인필요, true);
});

test("체크 칸은 근거가 메모에 없으면 체크하지 않고 알린다", () => {
  const { fields: f, issues } = fill([{ 이름: "고려사항", 글: "", 고른것: ["청력"], 근거: "귀가 어두우세요" }]);
  assert.deepEqual(f.고려사항.값, []);
  assert.equal(issues.length, 1);
});

test("체크 칸은 보기에 없는 것을 뺀다", () => {
  const text = "요즘 귀가 어두우세요.";
  const { fields: f, issues } = fill([{ 이름: "고려사항", 글: "", 고른것: ["청력", "치매"], 근거: "귀가 어두우세요" }], text);
  assert.deepEqual(f.고려사항.값, ["청력"]);
  assert.equal(issues.length, 1);
});

test("무거운 체크는 메모에 정해 둔 낱말이 있어야 한다", () => {
  const text = "요즘 많이 우울하시대요.";
  const { fields: f, issues } = fill([{ 이름: "고려사항", 글: "", 고른것: ["자살사고·시도"], 근거: "많이 우울하시대요" }], text);
  assert.deepEqual(f.고려사항.값, []);
  assert.equal(issues.length, 1);
});

test("시각은 메모에 근거가 있고 모양이 맞을 때만 쓰고, 소요시간을 계산한다", () => {
  const text = "열 시에 가서 열 시 오십 분에 나왔습니다.";
  const ok = fill([
    { 이름: "시작시간", 글: "10:00", 고른것: [], 근거: "열 시에 가서" },
    { 이름: "종료시간", 글: "10:50", 고른것: [], 근거: "열 시 오십 분에 나왔습니다" },
  ], text).fields;
  assert.equal(ok.소요시간.값, "50분");
  const bad = fill([
    { 이름: "시작시간", 글: "10:00", 고른것: [], 근거: "열 시에 방문" },
    { 이름: "종료시간", 글: "열한 시", 고른것: [], 근거: "열 시 오십 분에 나왔습니다" },
  ], text);
  assert.equal(bad.fields.시작시간.값, "");
  assert.equal(bad.fields.종료시간.값, "");
  assert.equal(bad.fields.소요시간.값, "");
  assert.equal(bad.issues.length, 2);
});

test("시각은 근거 문장에 그 시가 나와야 쓴다", () => {
  const run = (글: string, text: string) => fill([{ 이름: "시작시간", 글: [글], 고른것: [], 근거: text }], text).fields.시작시간.값;
  assert.equal(run("10:00", "밥이랑 국 다 드셨어요"), "");
  assert.equal(run("10:00", "열한 시에 갔어요"), "");
  assert.equal(run("01:00", "열한 시에 갔어요"), "");
  assert.equal(run("11:30", "열한 시 반에 갔어요"), "11:30");
  assert.equal(run("14:00", "오후 두 시에 갔어요"), "14:00");
  assert.equal(run("14:10", "2시 10분에 갔어요"), "14:10");
  assert.equal(run("09:00", "09:00에 갔어요"), "09:00");
  assert.equal(run("01:45", "오후 1:30에 갔어요"), "");
  assert.equal(run("13:30", "오후 1:30에 갔어요"), "13:30");
  assert.equal(run("10:00", "열 시 오십 분에 나왔어요"), "");
  assert.equal(run("10:35", "열 시 삼십오 분에 나왔어요"), "10:35");
  assert.equal(run("02:00", "오후 두 시에 갔어요"), "");
  assert.equal(run("01:00", "한 시간 있었어요"), "");
});

test("소요시간: 끝나는 시각이 더 빠르거나 비어 있으면 빈칸", () => {
  assert.equal(duration("10:00", "11:05"), "65분");
  assert.equal(duration("11:00", "10:00"), "");
  assert.equal(duration("", "10:00"), "");
});

test("AI가 맡지 않은 칸과 없는 칸에 쓴 답은 버리고 알린다", () => {
  const { fields: f, issues } = fill([
    { 이름: "소요시간", 글: ["90분"], 고른것: [], 근거: "화장실에서 넘어지셨대요" },
    { 이름: "없는 칸", 글: ["x"], 고른것: [], 근거: "화장실에서 넘어지셨대요" },
  ]);
  assert.equal(f.소요시간.값, "");
  assert.equal("없는 칸" in f, false);
  assert.equal(issues.length, 2);
});

test("AI 답이 이상한 모양이어도 멈추지 않는다", () => {
  for (const raw of [null, [], "x", { 업무일지_칸: "x" }, { 업무일지_칸: [null, 3, {}] }])
    assert.equal(fillFields(defs, raw, { memo }).fields.상담기록.값, "");
});

test("답 형식에는 AI가 맡은 칸만 있다", () => {
  const names = (buildFieldSchema(defs) as any).items.properties.이름.enum;
  assert.deepEqual(names, ["상담기록", "고려사항", "시작시간", "종료시간"]);
});

test("업무일지는 서식 제10호 칸만 채운다", () => {
  assert.deepEqual([...new Set(config.묶음.map((g) => g.서식))], ["제10호"]);
  assert.deepEqual(pickFields(config).map((d) => d.이름), ["서비스명", "시작시간", "종료시간", "소요시간"]);
  assert.match(buildFieldPrompt(config, pickFields(config)), /서비스명[^]*시작시간[^]*종료시간/);
});

test("태그를 물어볼 때 업무일지 칸도 한 번에 물어본다. 칸을 주지 않으면 태그만 물어본다", () => {
  const input = { memo, usual: [], history: [], visitDate: "2026-12-18" };
  assert.ok((buildSchema(tags, config) as any).properties.업무일지_칸);
  assert.ok(!(buildSchema(tags) as any).properties.업무일지_칸);
  assert.match(buildPrompt(tags, input, config).system, /# 업무일지_칸/);
  assert.doesNotMatch(buildPrompt(tags, input).system, /# 업무일지_칸/);
});

test("저장하는 칸: 제10호 칸과 다른 화면이 보내는 긴급 칸만 남기고, 상담 칸은 버린다", () => {
  const v = (값: string) => ({ 값, 출처: "직접 씀" });
  const kept = cleanFields({ 시작시간: v("10:00"), 발생일시: v("2026-12-18 09:00"), 가족사항: v("딸"), 종합의견: v("의견") }, config);
  assert.deepEqual(Object.keys(kept), ["시작시간", "발생일시"]);
});

test("저장할 때는 아는 칸만, 알맞은 모양만 남긴다", () => {
  const value = { 값: "x", 출처: "AI" };
  assert.deepEqual(cleanFields({ 시작시간: value, 종료시간: "글", 서비스명: { 값: 3 }, 이상한칸: value }, config), { 시작시간: value });
  for (const bad of [null, undefined, "x", []]) assert.deepEqual(cleanFields(bad, config), {});
});

test("숫자로 적힌 시각은 그대로만 인정한다", () => {
  const at = (글: string, text: string) => fill([{ 이름: "시작시간", 글: [글], 고른것: [], 근거: text }], text).fields.시작시간;
  assert.equal(at("21:00", "09:00에 도착했습니다").값, "");
  assert.equal(at("09:00", "09:00에 도착했습니다").값, "09:00");
});

test("오전·오후를 말하지 않았는데 이른 새벽이나 밤이면 확인이 필요하다", () => {
  const at = (글: string, text: string) => fill([{ 이름: "시작시간", 글: [글], 고른것: [], 근거: text }], text).fields.시작시간;
  assert.equal(at("22:00", "열 시에 도착했습니다").확인필요, true);
  assert.equal(at("10:00", "열 시에 도착했습니다").확인필요, undefined);
  assert.equal(at("22:00", "오후 열 시에 도착했습니다").확인필요, undefined);
});

test("메모에 나온 말이 하나도 없는 글은 확인이 필요하다", () => {
  const 근거 = "오른쪽 손목이 부어 있고 아프다고 하십니다";
  const write = (글: string) => fill([{ 이름: "상담기록", 글: [글], 고른것: [], 근거 }]).fields.상담기록;
  assert.equal(write("혈압 측정함.").확인필요, true);
  assert.equal(write("손목 통증 호소.").확인필요, undefined);
});
