import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compareWithPast, reasonToAsk, type Past } from "../lib/compare.ts";
import type { Change, TagConfig } from "../lib/tags.ts";
import { validate } from "../lib/validate.ts";

const tags: TagConfig = JSON.parse(readFileSync(new URL("../config/tags.json", import.meta.url), "utf8"));
const blank = validate({}, "메모", tags).result;
const row = (방향: string, more: Partial<Change> = {}): Change => ({ 항목: "식사량", 방향, 지난_방문과_비교: "", 내용: "내용", 근거: "", 이유: ["모름"], 이유_원문: "", ...more });
const past = (...days: Change[][]): Past[] => days.map((변화한_점, i) => ({ 방문일: `2026-12-0${i + 1}`, 방식: "방문", 변화한_점 }));
const compare = (c: Change, p: Past[]) => compareWithPast({ ...blank, 변화한_점: [c] }, p, "방문", tags).변화한_점[0];

test("비교: 처음, 이어짐, 다시 나타남을 지난 기록으로 정한다", () => {
  const worse = row("나빠짐"), better = row("좋아짐");
  assert.equal(compare(row("나빠짐", { 지난_방문과_비교: "더 나빠짐" }), []).지난_방문과_비교, "처음");
  assert.equal(compare(row("나빠짐", { 지난_방문과_비교: "더 나빠짐" }), past([worse])).지난_방문과_비교, "더 나빠짐");
  assert.equal(compare(row("나빠짐", { 지난_방문과_비교: "처음" }), past([worse])).지난_방문과_비교, "그대로");
  assert.equal(compare(row("나빠짐", { 지난_방문과_비교: "그대로" }), past([worse], [better])).지난_방문과_비교, "다시 나타남");
  assert.equal(compare(row("달라짐", { 지난_방문과_비교: "그대로" }), past([worse])).지난_방문과_비교, "처음");
  assert.equal(compare(row("좋아짐", { 지난_방문과_비교: "더 나빠짐" }), past([worse])).지난_방문과_비교, "나아지는 중");
  assert.equal(compare(row("나빠짐"), past([row("나빠짐", { 항목: "통증·질병" })])).지난_방문과_비교, "처음");
});

test("비교: 이어지는 동안은 지난번 이유를 이어 쓰고, 다시 나빠지면 새로 묻는다", () => {
  const told = row("나빠짐", { 이유: ["씹기 힘들대요"], 이유_원문: "씹기 힘드시대요" });
  assert.deepEqual(compare(row("나빠짐"), past([told])).이유, ["씹기 힘들대요"]);
  assert.deepEqual(compare(row("나빠짐"), past([told], [row("좋아짐")])).이유, ["모름"]);
  assert.deepEqual(compare(row("나빠짐", { 이유: ["아프대요"] }), past([told])).이유, ["아프대요"]);
});

test("확인 안 됨: 방문에서만, 한 번만 남긴다", () => {
  const p = past([row("나빠짐", { 내용: "반 공기" })]);
  const run = (list: Past[], method = "방문", result = blank) => compareWithPast(result, list, method, tags).체크해야_할_점;
  assert.match(run(p)[0].할_일, /반 공기.*확인 안 됨/);
  assert.equal(run(p, "전화").length, 0);
  assert.equal(run(p, "방문", { ...blank, 통화_상대: "연락 안 됨" }).length, 0);
  assert.equal(run(p, "방문", { ...blank, 식사량: { ...blank.식사량, 양: { 값: "보통" } } }).length, 0);
  assert.equal(run([...p, { 방문일: "2026-12-02", 방식: "방문", 체크해야_할_점: run(p) }]).length, 0);
  assert.equal(run([...p, { 방문일: "2026-12-02", 방식: "전화", 식사량: { 양: { 값: "보통" } } }]).length, 0);
  assert.equal(run(past([row("좋아짐")])).length, 0);
});

test("비교한 기록의 날짜가 지난 기록에 없으면 지우고 확인을 부탁한다", () => {
  const check = (날: string) => ({ 항목: "복약·음주", 할_일: "확인", 누가: "전담복지사 보고", 긴급: [], 직접_표시: [], 신호: "자기방임 의심", 비교한_기록: 날, 소식: "", 근거: "메모" });
  const r = compareWithPast({ ...blank, 체크해야_할_점: [check("2026-12-01"), check("2020-01-01")] }, [{ 방문일: "2026-12-01" }], "방문", tags).체크해야_할_점;
  assert.deepEqual(r.map((c) => [c.비교한_기록, c.확인필요]), [["2026-12-01", undefined], ["", true]]);
});

test("큰소리가 전에도 있었으면 학대 의심, 마지막으로 나온 날짜를 남긴다", () => {
  const memo = "오늘도 아드님이랑 크게 싸우셨대요.";
  const now = validate({ 집안_큰소리: memo }, memo, tags).result;
  const run = (list: Past[], result = now) => compareWithPast(result, list, "방문", tags).체크해야_할_점.filter((c) => c.긴급.length).map((c) => [c.항목, c.누가, c.긴급, c.비교한_기록]);
  const loud = { 방문일: "2026-12-01", 메모: "아드님과 언성을 높이셨대요." }, calm = { 방문일: "2026-12-05", 메모: "밥은 한 그릇 드셨어요. 족욕을 하신대요. 119에 신고함." };
  const hit = [["가족·사회관계", "전담복지사 보고", ["학대 의심"], "2026-12-01"]];
  assert.deepEqual(run([]), []);
  assert.deepEqual(run([calm]), []);
  assert.deepEqual(run([loud, calm]), hit);
  assert.deepEqual(run([loud, calm], blank), []); // 이번에 큰소리가 없으면 아니에요
  assert.deepEqual(run([{ 방문일: "2026-12-01", 메모: "경로당에서 화투를 치다 다투셨대요." }]), []);
  assert.deepEqual(run([{ ...loud, 상태: { "가족·사회관계": { 값: "나쁨" } } }]), hit); // 태그가 있는 기록
  assert.deepEqual(run([{ ...loud, 상태: { "가족·사회관계": { 값: "양호" } } }]), []);
});

test("원래 값을 바꾸지 않는다", () => {
  const before = JSON.stringify(blank);
  compareWithPast(blank, past([row("나빠짐")]), "방문", tags);
  assert.equal(JSON.stringify(blank), before);
});

test("이유 묻기: 나쁨 > 처음·다시 나타남 > 식사량 순서로 하나만", () => {
  const ask = (list: Change[], bad?: string) => reasonToAsk({ ...blank, 변화한_점: list, 상태: { ...blank.상태, ...(bad && { [bad]: { 값: "나쁨" } }) } }, tags);
  const meal = row("나빠짐", { 지난_방문과_비교: "그대로" }), mood = row("나빠짐", { 항목: "기분·정서", 지난_방문과_비교: "처음" }), pain = row("나빠짐", { 항목: "통증·질병", 지난_방문과_비교: "그대로" });
  assert.equal(ask([meal, mood, pain], "통증·질병"), "통증·질병");
  assert.equal(ask([meal, mood, pain]), "기분·정서");
  assert.equal(ask([pain, meal]), "식사량");
  assert.equal(ask([row("좋아짐"), row("나빠짐", { 이유: ["아프대요"] })]), null);
});
