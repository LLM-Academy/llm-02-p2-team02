// 시연용 로그인 규칙 시험 (lib/auth.ts) — 가짜 비밀번호·서명 값만 써요
// 실행: node --test tests/auth.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { ACCOUNTS, decide, loginMode, makeToken, MAX_AGE, passwordOk, readToken } from "../lib/auth.ts";

const SECRET = "test-secret";
const NOW = 1_800_000_000;
const [W, S] = ACCOUNTS;

test("환경 변수: 둘 다 없으면 off, 둘 다 있으면 on, 하나만 있으면 half", () => {
  assert.equal(loginMode({}), "off");
  assert.equal(loginMode({ LOGIN_PASSWORD: "a", LOGIN_SECRET: "b" }), "on");
  assert.equal(loginMode({ LOGIN_PASSWORD: "a" }), "half");
  assert.equal(loginMode({ LOGIN_SECRET: "b" }), "half");
});

test("비밀번호: 맞을 때만 통과, 비밀번호가 없으면 늘 실패", () => {
  assert.equal(passwordOk("pw", { LOGIN_PASSWORD: "pw" }), true);
  assert.equal(passwordOk("PW", { LOGIN_PASSWORD: "pw" }), false);
  assert.equal(passwordOk("", {}), false);
});

test("쿠키: 서명이 맞고 기한 안이면 계정, 고치거나 지나면 null", () => {
  const t = makeToken("S-01", SECRET, NOW);
  assert.equal(readToken(t, SECRET, NOW + 10)?.id, "S-01");
  assert.equal(readToken(t, SECRET, NOW + MAX_AGE + 1), null);
  assert.equal(readToken(t, "other-secret", NOW), null);
  assert.equal(readToken(t.replace("S-01", "W-01"), SECRET, NOW), null);
  assert.equal(readToken(makeToken("X-99", SECRET, NOW), SECRET, NOW), null);
  assert.equal(readToken("", SECRET, NOW), null);
});

test("off: 비밀번호 없이 시연 로그인과 업무 화면이 열려요", () => {
  assert.deepEqual(decide("/", "off", null), { kind: "pass" });
  assert.deepEqual(decide("/api/elders", "off", null), { kind: "pass" });
  assert.deepEqual(decide("/login", "off", null), { kind: "pass" });
});

test("half: 모두 막아요", () => {
  assert.equal(decide("/caregiver", "half", W).kind, "deny");
});

test("on + 로그인 안 함: 화면은 /login 으로, API 는 401", () => {
  assert.deepEqual(decide("/", "on", null), { kind: "redirect", to: "/login" });
  assert.deepEqual(decide("/social-worker", "on", null), { kind: "redirect", to: "/login" });
  const d = decide("/api/elders", "on", null);
  assert.equal(d.kind === "deny" && d.status, 401);
  assert.deepEqual(decide("/login", "on", null), { kind: "pass" });
  assert.deepEqual(decide("/api/login", "on", null), { kind: "pass" });
  assert.deepEqual(decide("/api/logout", "on", null), { kind: "pass" }); // 기한이 지난 뒤 눌러도 로그인 화면으로 가요
});

test("on + 로그인: 처음 화면은 내 직군 화면으로, 다른 직군 화면은 막아요", () => {
  assert.deepEqual(decide("/", "on", W), { kind: "redirect", to: "/caregiver" });
  assert.deepEqual(decide("/", "on", S), { kind: "redirect", to: "/social-worker" });
  assert.deepEqual(decide("/caregiver", "on", W), { kind: "pass" });
  assert.deepEqual(decide("/social-worker", "on", W), { kind: "redirect", to: "/caregiver" });
  assert.deepEqual(decide("/caregiver", "on", S), { kind: "redirect", to: "/social-worker" });
  assert.deepEqual(decide("/api/elders", "on", W), { kind: "pass" });
  assert.deepEqual(decide("/caregiverx", "on", S), { kind: "pass" }); // 이름만 비슷한 주소는 상관없어요
});

test("on + 로그인: 자료 주소도 직군별로 막아요", () => {
  for (const p of ["/api/social-worker/dashboard", "/api/emergencies/1/status", "/api/emergencies/latest", "/api/feedback", "/api/service-logs/view", "/api/elders/E-001/links"]) {
    const d = decide(p, "on", W);
    assert.equal(d.kind === "deny" && d.status, 403, p);
    assert.deepEqual(decide(p, "on", S), { kind: "pass" }, p);
  }
  for (const p of ["/api/elders", "/api/records", "/api/tag", "/api/transcribe", "/api/service-logs", "/api/caregiver-requests", "/api/caregiver-todos"]) {
    assert.deepEqual(decide(p, "on", W), { kind: "pass" }, p);
    const d = decide(p, "on", S);
    assert.equal(d.kind === "deny" && d.status, 403, p);
  }
});
