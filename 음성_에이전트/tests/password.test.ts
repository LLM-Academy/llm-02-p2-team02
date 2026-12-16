import { test } from "node:test";
import assert from "node:assert/strict";
import { gate } from "../lib/password.ts";
import { saveRecord } from "../lib/records.ts";

const basic = (password: string) => "Basic " + Buffer.from(`test:${password}`).toString("base64");

test("비밀번호가 맞아야만 통과", () => {
  const env = { APP_PASSWORD: "abc123" };
  assert.equal(gate(basic("abc123"), env), null);
  for (const header of [null, "", "Basic", "Basic !!!", "Bearer abc123", basic(""), basic("abc12"), basic("abc1234")])
    assert.equal(gate(header, env)?.status, 401, String(header));
});

test("인터넷(Vercel)에서 비밀번호를 안 정했으면 아무도 못 들어온다", () => {
  assert.equal(gate(basic("x"), { VERCEL: "1" })?.status, 503);
  assert.equal(gate(null, { VERCEL: "1", APP_PASSWORD: "" })?.status, 503);
  assert.equal(gate(null, { NODE_ENV: "production" })?.status, 503);
});

test("내 컴퓨터에서는 비밀번호 없이 쓴다", () => {
  assert.equal(gate(null, {}), null);
  assert.equal(gate(null, { NODE_ENV: "development", APP_PASSWORD: "abc123" }), null);
  assert.equal(gate(null, { NODE_ENV: "development", VERCEL: "1", APP_PASSWORD: "abc123" })?.status, 401);
});

test("인터넷(Vercel)에서는 저장할 수 없다고 안내한다", async () => {
  process.env.VERCEL = "1";
  try {
    await assert.rejects(saveRecord({ 사례번호: "E-001", 방문일: "2026-12-15" }), /저장할 수 없어요/);
  } finally {
    delete process.env.VERCEL;
  }
});

test("화면을 여는 것이 아니면 비밀번호 창을 띄우지 않고 안내만 보낸다", async () => {
  const env = { APP_PASSWORD: "abc123" };
  assert.ok(gate(null, env)!.headers.get("www-authenticate"));
  const quiet = gate(null, env, false)!;
  assert.equal(quiet.status, 401);
  assert.equal(quiet.headers.get("www-authenticate"), null);
  assert.match((await quiet.json()).error, /비밀번호/);
  assert.match((await gate(null, { VERCEL: "1" }, false)!.json()).error, /APP_PASSWORD/);
  assert.equal(gate(basic("abc123"), env, false), null);
});
