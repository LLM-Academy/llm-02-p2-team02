// 채은 AI 기능 3개 서버 틀 시험 — 진짜 제미나이·DB는 부르지 않고 가짜 AI 답으로만 시험해요
// 실행: node --test tests/ai.test.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { checkBasis, promptFrom, type AiRec, type AskAi } from "../lib/server/aiCore.ts";
import { consultPrep, FAILED, NO_CHANGE, type ConsultDeps } from "../lib/server/consultPrep.ts";
import { lineRecord, refreshAiLines, type LineDeps, type LineRow } from "../lib/server/aiLine.ts";
import { isLinkKind, LINK_FAILED, linkText, type LinkDeps } from "../lib/server/linkCard.ts";

const PROMPT = "가짜 지시문";
const rec = (id: string, day: string, memo: string, more: Partial<AiRec> = {}): AiRec =>
  ({ 기록번호: id, 일자: day, 방식: "방문", 메모: memo, 저장시각: `${day}T01:00:00Z`, 변화: [], 체크: [], ...more });
const RECS = [
  rec("R-1", "2026-12-01", "식사 잘 하셨어요"),
  rec("R-2", "2026-12-10", "치과는 멀어서 혼자 못 가신다고 하셨어요. 밥을 반 공기만 드셨어요", { 변화: ["식사량 나빠짐: 반 공기"] }),
];
/** 가짜 AI: 부른 횟수를 세고 정해 둔 답을 돌려줘요 (Error 면 던져요) */
const fakeAi = (answer: unknown) => {
  const calls: { system: string; user: string }[] = [];
  const ask: AskAi = async (p) => { calls.push(p); if (answer instanceof Error) throw answer; return answer; };
  return { ask, calls };
};
const consultDeps = (ask: AskAi, more: Partial<ConsultDeps> = {}): ConsultDeps =>
  ({ elder: async () => ({ 서비스상태: "서비스중", 긴급: false }), records: async () => RECS, prompt: async () => PROMPT, ask, ...more });

/* ---------- 공통 ---------- */
test("프롬프트 파일 3개는 아직 '채은님 프롬프트 자리'라서 AI를 부르지 않아요", () => {
  for (const f of ["consult-prep", "today-line", "link-card"]) {
    const md = readFileSync(new URL(`../config/prompts/${f}.md`, import.meta.url), "utf8");
    assert.equal(promptFrom(md), null, f);
  }
  assert.equal(promptFrom("<!-- 설명 -->\n질문을 만들어 줘"), "질문을 만들어 줘");
});

test("근거 원문은 실제 기록 메모에 있는 글자만 (띄어쓰기·따옴표 차이는 봐줘요)", () => {
  assert.deepEqual(checkBasis(RECS, "R-2", "“치과는 멀어서  혼자 못 가신다고”"), { 기록번호: "R-2", 일자: "2026-12-10", 방식: "방문", 원문: "치과는 멀어서  혼자 못 가신다고" });
  assert.equal(checkBasis(RECS, "R-2", "치과에 자주 가신다"), null); // 지어낸 글
  assert.equal(checkBasis(RECS, "R-1", "치과는 멀어서"), null); // 다른 기록의 글
  assert.equal(checkBasis(RECS, "R-9", "식사"), null); // 없는 기록번호
});

/* ---------- 1. 상담 준비 ---------- */
test("상담 준비: 있음 — 근거가 맞는 질문만, 3개까지, 일자·방식은 서버가 채워요", async () => {
  const ai = fakeAi({ 질문: [
    { 질문: "치과에 함께 가실 분이 있으세요?", 기록번호: "R-2", 원문: "치과는 멀어서 혼자 못 가신다고" },
    { 질문: "지어낸 근거 질문", 기록번호: "R-2", 원문: "병원에 입원하셨다" },
    { 질문: "식사는 어떠세요?", 기록번호: "R-2", 원문: "반 공기만" },
    { 질문: "치과에 함께 가실 분이 있으세요?", 기록번호: "R-2", 원문: "치과는" }, // 같은 질문
    { 질문: "세 번째", 기록번호: "R-1", 원문: "식사 잘" },
    { 질문: "네 번째", 기록번호: "R-1", 원문: "잘 하셨어요" },
  ] });
  const out = await consultPrep("E-001", consultDeps(ai.ask));
  assert.equal(out.상태, "있음");
  assert.equal(out.안내, null);
  assert.deepEqual(out.질문.map((x) => x.질문), ["치과에 함께 가실 분이 있으세요?", "식사는 어떠세요?", "세 번째"]);
  assert.deepEqual(out.질문[0].근거, { 기록번호: "R-2", 일자: "2026-12-10", 방식: "방문", 원문: "치과는 멀어서 혼자 못 가신다고" });
  assert.equal(ai.calls.length, 1);
  assert.equal(ai.calls[0].system, PROMPT);
  assert.match(ai.calls[0].user, /<기록>[\s\S]*R-2[\s\S]*달라진 점: 식사량 나빠짐/);
});

test("상담 준비: 달라진 기록이 없으면 AI를 부르지 않아요", async () => {
  const ai = fakeAi({ 질문: [] });
  const out = await consultPrep("E-001", consultDeps(ai.ask, { records: async () => [RECS[0]] }));
  assert.deepEqual(out, { 상태: "달라진 기록 없음", 질문: [], 안내: NO_CHANGE });
  assert.equal(ai.calls.length, 0);
});

test("상담 준비: AI 실패·한도·근거 틀림·프롬프트 없음 → 만들지 못함", async () => {
  const limit = Object.assign(new Error("제미나이 사용 한도를 넘었어요."), { status: 429 });
  for (const deps of [
    consultDeps(fakeAi(limit).ask),
    consultDeps(fakeAi({ 질문: [{ 질문: "q", 기록번호: "R-2", 원문: "없는 글자" }] }).ask),
    consultDeps(fakeAi({ 엉뚱: 1 }).ask),
    consultDeps(fakeAi({ 질문: [] }).ask, { prompt: async () => "채은님 프롬프트 자리" }),
  ]) assert.deepEqual(await consultPrep("E-001", deps), { 상태: "만들지 못함", 질문: [], 안내: FAILED });
});

test("상담 준비: 서비스중이 아닌 분·긴급 칸에 있는 분은 거절 (409)", async () => {
  const ai = fakeAi({ 질문: [] });
  await assert.rejects(consultPrep("E-001", consultDeps(ai.ask, { elder: async () => ({ 서비스상태: "중지", 긴급: false }) })), { status: 409 });
  await assert.rejects(consultPrep("E-001", consultDeps(ai.ask, { elder: async () => ({ 서비스상태: "서비스중", 긴급: true }) })), { status: 409 });
  assert.equal(ai.calls.length, 0);
});

/* ---------- 2. 오늘의 목록 AI 한 줄 ---------- */
const row = (id: string, rank: number, AI한줄: string | null = null): LineRow => ({ 사례번호: id, 순위: rank, 이유: "식사량 평소보다 나빠짐 (12/10부터)", 근거: null, AI한줄 });
const lineDeps = (rows: LineRow[], ask: AskAi, more: Partial<LineDeps> = {}) => {
  const saved: Record<string, string> = {};
  const deps: LineDeps = {
    rows: async () => rows, records: async (id) => (id === "E-빈" ? [] : RECS), prompt: async () => PROMPT, ask,
    save: async (id, json) => { saved[id] = json; }, now: () => "2026-12-15T00:10:00Z", ...more,
  };
  return { deps, saved };
};

test("AI 한 줄: 문장·읽은 가장 최근 기록번호·만든시각을 저장하고, 기록번호가 같으면 다시 안 만들어요", async () => {
  const ai = fakeAi({ 문장: "식사가 줄면서 치과도 못 가세요" });
  const same = JSON.stringify({ 문장: "전에 만든 문장", 기록번호: "R-2", 만든시각: "2026-12-14T00:00:00Z" });
  const old = JSON.stringify({ 문장: "옛 문장", 기록번호: "R-1", 만든시각: "2026-12-02T00:00:00Z" });
  const { deps, saved } = lineDeps([row("E-1", 1), row("E-2", 2, same), row("E-3", 3, old), row("E-빈", 4)], ai.ask);
  const out = await refreshAiLines(deps);
  assert.deepEqual(out, { 만듦: 2, 그대로: 1, 실패: 0, 기록없음: 1, 남음: 0, 프롬프트: true });
  assert.equal(ai.calls.length, 2);
  assert.deepEqual(JSON.parse(saved["E-1"]), { 문장: "식사가 줄면서 치과도 못 가세요", 기록번호: "R-2", 만든시각: "2026-12-15T00:10:00Z" });
  assert.equal(lineRecord(saved["E-3"]), "R-2");
  assert.ok(!("E-2" in saved));
});

test("AI 한 줄: 실패하면 쓰지 않고, 한도(429)면 남은 분은 다음에 · 한 번에 batch 명까지", async () => {
  const limit = Object.assign(new Error("한도"), { status: 429 });
  const a = lineDeps([row("E-1", 1), row("E-2", 2), row("E-3", 3)], fakeAi(limit).ask);
  assert.deepEqual(await refreshAiLines(a.deps), { 만듦: 0, 그대로: 0, 실패: 1, 기록없음: 0, 남음: 2, 프롬프트: true });
  assert.deepEqual(a.saved, {});
  const long = lineDeps([row("E-1", 1)], fakeAi({ 문장: "가".repeat(61) }).ask);
  assert.equal((await refreshAiLines(long.deps)).실패, 1);
  const b = lineDeps([row("E-3", 3), row("E-1", 1), row("E-2", 2)], fakeAi({ 문장: "한 줄" }).ask);
  assert.deepEqual(await refreshAiLines(b.deps, 2), { 만듦: 2, 그대로: 0, 실패: 0, 기록없음: 0, 남음: 1, 프롬프트: true });
  assert.deepEqual(Object.keys(b.saved), ["E-1", "E-2"]); // 순위 위에서부터
});

test("AI 한 줄: 프롬프트가 아직 없으면 부르지 않아요", async () => {
  const ai = fakeAi({ 문장: "x" });
  const { deps, saved } = lineDeps([row("E-1", 1)], ai.ask, { prompt: async () => "채은님 프롬프트 자리" });
  assert.equal((await refreshAiLines(deps)).프롬프트, false);
  assert.equal(ai.calls.length, 0);
  assert.deepEqual(saved, {});
});

/* ---------- 3. 연계 추천 카드 문장 ---------- */
const linkDeps = (ask: AskAi, more: Partial<LinkDeps> = {}): LinkDeps =>
  ({ elder: async () => ({ 서비스상태: "서비스중", 평소: "하루 세 끼", 돌봄군: "일반돌봄군" }), records: async () => RECS, prompt: async () => PROMPT, ask, ...more });

test("연계 카드: 서비스 목표·상세내용 + 확인된 근거, 근거가 틀리면 근거만 빼요", async () => {
  const ai = fakeAi({ 서비스_목표: "식사를 거르지 않게 해요", 상세내용: "푸드뱅크 식료품 지원을 안내해요", 기록번호: "R-2", 원문: "밥을 반 공기만 드셨어요" });
  const out = await linkText("E-001", "생활지원", "돈이 부족해 보여요", linkDeps(ai.ask));
  assert.equal(out.상태, "있음");
  assert.equal(out.서비스_목표, "식사를 거르지 않게 해요");
  assert.equal(out.근거?.기록번호, "R-2");
  assert.match(ai.calls[0].user, /종류="생활지원" 제7호="연계 서비스 › 생활지원연계 › 식료품 지원" 이유="돈이 부족해 보여요"/);
  const bad = await linkText("E-001", "생활지원", "x", linkDeps(fakeAi({ 서비스_목표: "a", 상세내용: "b", 기록번호: "R-2", 원문: "지어낸 말" }).ask));
  assert.equal(bad.상태, "있음");
  assert.equal(bad.근거, null);
});

test("연계 카드: 실패·빈 답·프롬프트 없음 → 만들지 못함, 기록 없음 → AI 안 부름, 서비스중 아니면 거절", async () => {
  for (const deps of [linkDeps(fakeAi(new Error("x")).ask), linkDeps(fakeAi({ 서비스_목표: "", 상세내용: "b" }).ask), linkDeps(fakeAi({}).ask, { prompt: async () => null })]) {
    const out = await linkText("E-001", "특화", "기분이 처져 보여요", deps);
    assert.deepEqual([out.상태, out.안내], ["만들지 못함", LINK_FAILED]);
  }
  const ai = fakeAi({});
  assert.equal((await linkText("E-001", "특화", "x", linkDeps(ai.ask, { records: async () => [] }))).상태, "기록 없음");
  await assert.rejects(linkText("E-001", "특화", "x", linkDeps(ai.ask, { elder: async () => ({ 서비스상태: "사후관리", 평소: null, 돌봄군: null }) })), { status: 409 });
  assert.equal(ai.calls.length, 0);
  assert.ok(isLinkKind("건강지원 · 틀니") && !isLinkKind("아무거나"));
});
