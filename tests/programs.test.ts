// 지원 사업 표: 31개가 모두 있고, 동마다 통합돌봄 창구가 나오고, 추천하면 안 되는 사업이 안 섞였는지
import assert from "node:assert/strict";
import { test } from "node:test";
import { AREAS, NOT_FOR_US, PROGRAMS, areasFor, careDesk, programsIn } from "../lib/programs.ts";

test("지원 사업 31개 · 이름이 겹치지 않고 분야마다 있다", () => {
  assert.equal(PROGRAMS.length, 31);
  assert.equal(new Set(PROGRAMS.map((p) => p.name)).size, 31);
  for (const a of AREAS) assert.ok(programsIn(a).length > 0, a);
  for (const p of PROGRAMS) assert.match(p.url, /^https:\/\/www\.(bokjiro\.go\.kr|dalseo\.daegu\.kr|daegu\.go\.kr)\//);
});

test("추천하지 않는 사업은 목록에 없다", () => {
  for (const [name] of NOT_FOR_US) assert.ok(!PROGRAMS.some((p) => p.name === name), name);
});

test("통합돌봄 창구: 동 이름 표기가 달라도 찾고, 모르는 동은 구청", () => {
  assert.deepEqual(careDesk("두류1.2동"), { name: "두류1·2동 행정복지센터", tel: "053-667-4068" });
  assert.equal(careDesk("송현2동").tel, "053-667-4771");
  assert.equal(careDesk("없는동").tel, "053-667-3672");
});

test("추천 카드와 맞는 사업이 먼저 · 장기요양은 저절로 나오지 않는다", () => {
  assert.match(programsIn("건강지원", ["건강지원 · 틀니"])[0].name, /틀니/);
  assert.deepEqual(areasFor({ group: "중점" }, ["특화", "장기요양"]), ["특화지원", "통합돌봄"]);
  assert.deepEqual(areasFor({ group: "일반" }, []), ["생활지원"]);
});
