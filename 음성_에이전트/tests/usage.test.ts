import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { createServer, type Server, type ServerResponse } from "node:http";
import { readFileSync } from "node:fs";
import { tagMemo } from "../lib/gemini.ts";
import type { TagConfig } from "../lib/tags.ts";

const tags: TagConfig = JSON.parse(readFileSync(new URL("../config/tags.json", import.meta.url), "utf8"));
const table = readFileSync(new URL("../db/AI사용_표.sql", import.meta.url), "utf8");
const input = { memo: "메모", usual: [], history: [], visitDate: "2026-12-15" };
const { DatabaseSync } = await import("node:sqlite" as string);

// 가짜 서버 하나가 제미나이(/v1beta)와 DB(나머지) 노릇을 함께 해요
let db = new DatabaseSync(":memory:"), server: Server, baseUrl = "";
let ai: { status?: number; text?: string }[] = [], asked = 0;
let onDb: ((res: ServerResponse) => void) | null = null; // DB가 고장 난 척할 때
before(async () => {
  server = createServer(async (req, res) => {
    let body = "";
    for await (const c of req) body += c;
    const send = (status: number, data: unknown) => res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(data));
    if (req.url!.startsWith("/v1beta")) {
      const r = ai[Math.min(asked++, ai.length - 1)];
      return send(r.status ?? 200, { steps: [{ type: "model_output", content: [{ type: "text", text: r.text ?? "" }] }] });
    }
    if (onDb) return onDb(res);
    const { sql, params } = JSON.parse(body);
    send(200, { success: true, result: [{ success: true, results: db.prepare(sql).all(...params) }] });
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  baseUrl = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
});
after(() => { server.closeAllConnections(); server.close(); });
beforeEach(() => {
  db = new DatabaseSync(":memory:");
  db.exec(table);
  ai = [{ text: '{"업무내용":"ok"}' }]; asked = 0; onDb = null;
  Object.assign(process.env, { CLOUDFLARE_API_BASE: baseUrl, CLOUDFLARE_ACCOUNT_ID: "a", CLOUDFLARE_D1_DATABASE_ID: "d", CLOUDFLARE_API_TOKEN: "t" });
});
const rows = () => db.prepare('SELECT "에이전트", "횟수" FROM "AI사용" ORDER BY 1').all().map((r: object) => ({ ...r }));
const tag = (agent?: string) => tagMemo(tags, input, { key: "k", baseUrl, agent });

test("AI를 부르면 음성으로 1번 세고, 이름을 주면 그 이름으로 센다", async () => {
  await tag();
  await tag();
  await tag("태깅");
  assert.deepEqual(rows(), [{ 에이전트: "음성", 횟수: 2 }, { 에이전트: "태깅", 횟수: 1 }]);
});

test("다시 부른 것과 실패한 것도 센다", async () => {
  ai = [{ status: 503 }, { text: "{깨진 답" }, { text: '{"업무내용":"ok"}' }];
  await tag();
  assert.deepEqual(rows(), [{ 에이전트: "음성", 횟수: 3 }]);
  ai = [{ status: 429 }]; asked = 0;
  await assert.rejects(tag(), /한도를 넘었어요/);
  assert.deepEqual(rows(), [{ 에이전트: "음성", 횟수: 4 }]);
});

test("부르지 않았으면 세지 않는다", async () => {
  await assert.rejects(tagMemo(tags, input, { baseUrl }), /키가 없어요/);
  assert.deepEqual(rows(), []);
});

test("DB가 고장 나거나 설정이 없어도 태그는 그대로 나온다", async () => {
  onDb = (res) => res.writeHead(400).end("{}");
  assert.deepEqual(await tag(), { 업무내용: "ok" });
  delete process.env.CLOUDFLARE_API_TOKEN;
  assert.deepEqual(await tag(), { 업무내용: "ok" });
});

test("DB가 답하지 않아도 오래 기다리지 않는다", async () => {
  onDb = () => {};
  const began = Date.now();
  assert.deepEqual(await tag(), { 업무내용: "ok" });
  assert.ok(Date.now() - began < 5000);
});
