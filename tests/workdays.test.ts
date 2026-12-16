// 쉬는 날 기한 앞당기기. 실행: node --test tests/workdays.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { addMonth, monthDays, toWorkday } from "../lib/workdays.ts";
const go = (iso: string, today = "2026-12-15", overdue = false) => { const c = toWorkday({ iso, date: "", overdue }, today); return [c.iso, c.due]; };
test("토·일은 금요일로", () => { assert.deepEqual(go("2027-01-10"), ["2027-01-08", "2027-01-10"]); });
test("성탄절 다음 토요일은 12/24로", () => { assert.deepEqual(go("2026-12-26"), ["2026-12-24", "2026-12-26"]); });
test("새해 첫날과 그 뒤 일요일은 해를 넘어 12/31로", () => { assert.equal(go("2027-01-01")[0], "2026-12-31"); assert.equal(go("2027-01-03")[0], "2026-12-31"); });
test("평일은 그대로", () => { assert.deepEqual(go("2026-12-21"), ["2026-12-21", undefined]); });
test("앞당기면 오늘보다 앞이면 그대로", () => { assert.deepEqual(go("2026-12-20", "2026-12-19"), ["2026-12-20", undefined]); });
test("기한이 지난 일정은 그대로", () => { assert.deepEqual(go("2026-12-13", "2026-12-15", true), ["2026-12-13", undefined]); });
test("설 연휴와 대체공휴일은 그 앞 금요일로", () => { assert.equal(go("2027-02-09")[0], "2027-02-05"); });
test("달력은 월요일부터 일요일까지, 해를 넘겨도 맞게", () => { const d = monthDays("2026-12"); assert.deepEqual([d[0], d.at(-1), d.length], ["2026-11-30", "2027-01-03", 35]); assert.equal(monthDays("2027-02").length, 28); });
test("달 넘기기", () => { assert.equal(addMonth("2026-12", 1), "2027-01"); assert.equal(addMonth("2027-01", -1), "2026-12"); });
