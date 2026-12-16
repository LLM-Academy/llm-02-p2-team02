// 연계 추천의 이유(원인) 시험 (채은 12/14 부탁 · 2026-12-16). DB와 AI를 부르지 않아요. 모두 지어낸 예시예요
import assert from "node:assert/strict";
import { test } from "node:test";
import { planFor, splitCause } from "../lib/links.ts";
import { pickCause, type AnswerRow, type ReasonRow } from "../lib/server/cause.ts";
import { linkText, type LinkDeps } from "../lib/server/linkCard.ts";

const dayOf = (iso: string) => (iso ? new Date(Date.parse(iso) + 9 * 3_600_000).toISOString().slice(0, 10) : ""); // lib/server/sw.ts dayOf 와 같은 한국 날짜
const said = (일자: string, 이유: string, more: Partial<ReasonRow> = {}): ReasonRow => ({ 일자, 이유, 이유_원문: null, ...more });
const ans = (답변시각: string, 답변: string): AnswerRow => ({ 답변, 답변시각 });
const kinds = (cause: string) => [...new Set(splitCause(cause).flatMap((c) => planFor(c).kinds))];

test("쉼표로 이어진 이유를 버튼 이름대로 나눠서 카드를 찾아요", () => {
  assert.deepEqual(splitCause("돈이 부족해 보여요, 입맛이 없대요"), ["돈이 부족해 보여요", "입맛이 없대요"]);
  assert.deepEqual(kinds("돈이 부족해 보여요, 입맛이 없대요"), ["생활지원"]);
  assert.deepEqual(kinds("기분이 처져 보여요, 돈이 부족해 보여요, 씹기 힘들대요"), ["특화", "생활지원", "건강지원 · 보건소"]);
});
test("같은 카드로 가는 이유가 둘이어도 카드는 한 장", () => {
  assert.deepEqual(kinds("돈이 부족해 보여요, 장보기·식사 준비가 어려워요"), ["생활지원"]);
});
test("하나짜리 이유는 전과 같고, 직접 말한 글은 쉼표가 있어도 나누지 않아요", () => {
  assert.deepEqual(splitCause("아프대요"), ["아프대요"]);
  assert.deepEqual(splitCause("반찬이 떨어졌는데, 장 보러 갈 사람이 없대요"), ["반찬이 떨어졌는데, 장 보러 갈 사람이 없대요"]);
  assert.deepEqual(splitCause("돈이 부족해 보여요, 반찬이 떨어졌는데, 갈 사람이 없대요"), ["돈이 부족해 보여요", "반찬이 떨어졌는데, 갈 사람이 없대요"]);
  assert.deepEqual(splitCause("아프대요, 모르겠어요"), ["아프대요"]);
});

test("변화한점 이유는 첫 개만이 아니라 모두 써요 (기타는 원문)", () => {
  assert.equal(pickCause([said("2026-12-10", "입맛이 없대요;돈이 부족해 보여요")], [], dayOf), "입맛이 없대요, 돈이 부족해 보여요");
  assert.equal(pickCause([said("2026-12-10", "아프대요;기타", { 이유_원문: "이가 흔들린대요" })], [], dayOf), "아프대요, 이가 흔들린대요");
  assert.equal(pickCause([said("2026-12-10", "기타")], [], dayOf), "기타");
});
test("변화한점과 확인 요청 답 중 더 최근 것", () => {
  assert.equal(pickCause([said("2026-12-14", "입맛이 없대요")], [ans("2026-12-10T01:00:00Z", "돈이 부족해 보여요")], dayOf), "입맛이 없대요");
  assert.equal(pickCause([said("2026-12-08", "입맛이 없대요")], [ans("2026-12-10T01:00:00Z", "돈이 부족해 보여요")], dayOf), "돈이 부족해 보여요");
  // 한국 시각으로 자정을 넘긴 답 (세계 표준시로는 전날)
  assert.equal(pickCause([said("2026-12-10", "입맛이 없대요")], [ans("2026-12-10T16:00:00Z", "아프대요")], dayOf), "아프대요");
});
test("같은 날이면 저장한 시각까지 보고, 나중에 한꺼번에 올린 기록은 날짜만 봐요", () => {
  const a = [ans("2026-12-14T03:00:00Z", "돈이 부족해 보여요")];
  assert.equal(pickCause([said("2026-12-14", "입맛이 없대요", { 저장시각: "2026-12-14T05:00:00Z" })], a, dayOf), "입맛이 없대요");
  assert.equal(pickCause([said("2026-12-14", "입맛이 없대요", { 저장시각: "2026-12-14T01:00:00Z" })], a, dayOf), "돈이 부족해 보여요");
  assert.equal(pickCause([said("2026-12-01", "입맛이 없대요", { 저장시각: "2026-12-15T01:00:00Z" })], a, dayOf), "돈이 부족해 보여요");
});
test("모르겠어요·모름은 이미 아는 이유를 덮지 않아요", () => {
  assert.equal(pickCause([said("2026-12-08", "아프대요"), said("2026-12-14", "모름")], [], dayOf), "아프대요");
  assert.equal(pickCause([said("2026-12-08", "아프대요")], [ans("2026-12-14T01:00:00Z", "모르겠어요")], dayOf), "아프대요");
  assert.equal(pickCause([said("2026-12-08", "모름")], [], dayOf), "모르겠어요");
  assert.equal(pickCause([], [], dayOf), null);
});

test("link-card: 이유가 여러 개여도 프롬프트에 그대로 들어가요", async () => {
  let user = "";
  const deps: LinkDeps = {
    elder: async () => ({ 서비스상태: "서비스중", 평소: null, 돌봄군: "일반돌봄군" }),
    records: async () => [{ 기록번호: "R1", 일자: "2026-12-14", 방식: "방문", 메모: "반찬이 없어서 밥만 조금 드셨대요", 저장시각: "2026-12-14T01:00:00Z", 변화: [], 체크: [] }],
    prompt: async () => "가짜 지시문", ask: async (p) => { user = p.user; return { 서비스_목표: "식료품 지원", 상세내용: "식료품을 잇는다", 기록번호: "R1", 원문: "반찬이 없어서" }; },
  };
  await linkText("E-001", "생활지원", "돈이 부족해 보여요, 장보기·식사 준비가 어려워요", deps);
  assert.ok(user.includes('이유="돈이 부족해 보여요, 장보기·식사 준비가 어려워요"'));
});
