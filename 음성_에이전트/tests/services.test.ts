import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createServer, type IncomingMessage, type Server } from "node:http";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { transcribe } from "../lib/deepgram.ts";
import { tagMemo } from "../lib/gemini.ts";
import { findElder } from "../lib/elders.ts";
import { recentHistory, saveRecord } from "../lib/records.ts";
import type { TagConfig } from "../lib/tags.ts";

const tags: TagConfig = JSON.parse(readFileSync(new URL("../config/tags.json", import.meta.url), "utf8"));
const input = { memo: "메모", usual: [], history: [], visitDate: "2026-12-15" };
const audio = new Uint8Array([1, 2, 3]).buffer;

// 진짜 Deepgram·제미나이 대신 답하는 가짜 서버
let server: Server;
let baseUrl = "";
let replies: { status?: number; body: unknown }[] = [];
let calls: { req: IncomingMessage; body: string }[] = [];
const reply = (...r: typeof replies) => { replies = r; calls = []; };

before(async () => {
  server = createServer(async (req, res) => {
    let body = "";
    for await (const c of req) body += c;
    calls.push({ req, body });
    const r = replies[Math.min(calls.length, replies.length) - 1];
    res.writeHead(r.status ?? 200, { "Content-Type": "application/json" }).end(JSON.stringify(r.body));
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  baseUrl = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
});
after(() => server.close());

const heard = (transcript: string, words: object[] = []) => ({ body: { results: { channels: [{ alternatives: [{ transcript, words }] }] } } });
const said = (text: string) => ({ body: { steps: [{ type: "thought" }, { type: "model_output", content: [{ type: "text", text }] }] } });
const message = (m: RegExp) => (e: Error) => m.test(e.message);

test("Deepgram: 한국어 nova-3로 보내고 글과 안 들린 낱말을 받는다", async () => {
  reply(heard("어르신 틀니", [{ word: "어르신", confidence: 0.9 }, { word: "틀니", confidence: 0.3 }]));
  assert.deepEqual(await transcribe(audio, "audio/webm", { key: "k", terms: ["틀니", "반 공기"], baseUrl }), { text: "어르신 틀니", unsure: ["틀니"] });
  const url = new URL(calls[0].req.url!, baseUrl);
  assert.equal(url.pathname, "/v1/listen");
  assert.equal(url.searchParams.get("model"), "nova-3");
  assert.equal(url.searchParams.get("language"), "ko");
  assert.deepEqual(url.searchParams.getAll("keyterm"), ["틀니", "반 공기"]);
  assert.equal(calls[0].req.headers.authorization, "Token k");
});

test("Deepgram: 키가 없음 / 빈 녹음 / 소리 없음 / 키가 틀림 / 한도 초과", async () => {
  await assert.rejects(transcribe(audio, "audio/webm", { baseUrl }), message(/키가 없어요/));
  await assert.rejects(transcribe(new ArrayBuffer(0), "audio/webm", { key: "k", baseUrl }), message(/녹음된 소리가 없어요/));
  reply(heard(""));
  await assert.rejects(transcribe(audio, "audio/webm", { key: "k", baseUrl }), message(/알아듣지 못했어요/));
  reply({ status: 401, body: {} });
  await assert.rejects(transcribe(audio, "audio/webm", { key: "k", baseUrl }), message(/키가 맞지 않/));
  reply({ status: 429, body: {} });
  await assert.rejects(transcribe(audio, "audio/webm", { key: "k", baseUrl }), message(/한도를 넘었어요/));
  await assert.rejects(transcribe(audio, "audio/webm", { key: "k", baseUrl: "http://127.0.0.1:1" }), message(/연결하지 못했어요/));
});

test("제미나이: 지시문과 답 형식을 보내고 JSON을 받는다", async () => {
  reply(said('{"업무내용":"안부 확인."}'));
  assert.deepEqual(await tagMemo(tags, input, { key: "k", baseUrl }), { 업무내용: "안부 확인." });
  const body = JSON.parse(calls[0].body);
  assert.equal(calls[0].req.url, "/v1beta/interactions");
  assert.equal(calls[0].req.headers["x-goog-api-key"], "k");
  assert.equal(body.response_format.mime_type, "application/json");
  assert.ok(body.response_format.schema.properties.상태);
});

test("제미나이: 답이 깨지면 한 번 더 묻고, 또 깨지면 안내", async () => {
  reply(said("{깨진 답"), said('{"업무내용":"ok"}'));
  assert.deepEqual(await tagMemo(tags, input, { key: "k", baseUrl }), { 업무내용: "ok" });
  reply(said("{깨진 답"));
  await assert.rejects(tagMemo(tags, input, { key: "k", baseUrl }), message(/AI 답을 읽지 못했어요/));
  assert.equal(calls.length, 2);
  await assert.rejects(tagMemo(tags, input, { baseUrl }), message(/키가 없어요/));
});

test("서비스가 붐비면(503) 기다렸다가 다시 시도하고, 계속 붐비면 안내", async () => {
  reply({ status: 503, body: {} }, said('{"업무내용":"ok"}'));
  assert.deepEqual(await tagMemo(tags, input, { key: "k", baseUrl }), { 업무내용: "ok" });
  reply({ status: 503, body: {} });
  await assert.rejects(tagMemo(tags, input, { key: "k", baseUrl }), message(/붐벼요/));
  assert.equal(calls.length, 3);
});

test("지난 기록: 방문일 앞의 최근 2번, 저장한 기록이 견본보다 먼저, 깨진 파일은 건너뜀", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "records-"));
  process.env.RECORDS_DIR = dir;
  try {
    const elder = (await findElder("E-001"))!;
    assert.deepEqual((await recentHistory(elder, "2026-12-15", 2)).history.map((h) => h.방문일), ["2026-12-01", "2026-12-08"]);
    assert.deepEqual((await recentHistory(elder, "2026-09-29")).history, []);
    await saveRecord({ 사례번호: "E-001", 방문일: "2026-12-08", 메모: "저장한 메모" });
    writeFileSync(path.join(dir, "E-001_broken_1.json"), "{");
    assert.equal((await recentHistory(elder, "2026-12-15", 2)).history[1].메모, "저장한 메모");
  } finally {
    delete process.env.RECORDS_DIR;
    rmSync(dir, { recursive: true });
  }
});
