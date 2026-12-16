// 더미데이터 메모로 태그를 시험해요. 메모만 AI에 보내고, 정답(줄거리·식사량)은 채점할 때만 봐요. DB에는 저장하지 않아요.
// 실행: npm run dummy -- "../더미데이터/달서구_240_v2" 001-240      맨 뒤에 E-001,E-002 처럼 붙이면 그분들만 시험해요
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tagMemo } from "../lib/gemini.ts";
import type { TagConfig, TagResult } from "../lib/tags.ts";
import { compareWithPast } from "../lib/compare.ts";
import { validate } from "../lib/validate.ts";

const [dir, range, only = ""] = process.argv.slice(2);
const tags: TagConfig = JSON.parse(readFileSync(new URL("../config/tags.json", import.meta.url), "utf8"));
const END = "2026-12-15"; // 기준일

type Row = Record<string, string>;
function csv(name: string): Row[] {
  const text = readFileSync(path.join(dir, `${name}_${range}.csv`), "utf8").replace(/^﻿/, "");
  const rows: string[][] = [[""]];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i], row = rows.at(-1)!;
    if (quoted) { if (c !== '"') row[row.length - 1] += c; else if (text[i + 1] === '"') { row[row.length - 1] += c; i++; } else quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === ",") row.push("");
    else if (c === "\n") rows.push([""]);
    else if (c !== "\r") row[row.length - 1] += c;
  }
  const [head, ...body] = rows.filter((r) => r.length > 1);
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ""])));
}

const elders = csv("어르신"), visits = csv("방문기록");
const answers = csv("정답"); // 채점할 때만 봐요
const story = new Map(answers.map((a) => [a.사례번호, a]));
const person = new Map(elders.map((e) => [e.사례번호, e]));
const byPerson = Map.groupBy(visits.filter((v) => v.일자 <= END), (v) => v.사례번호);
for (const list of byPerson.values()) list.sort((a, b) => (a.일자 + a.시작시간).localeCompare(b.일자 + b.시작시간));
// 뽑는 순서는 늘 같아요
const pick = <T,>(list: T[], n: number) => list.length <= n ? list : Array.from({ length: n }, (_, i) => list[Math.floor((i + 0.5) * list.length / n)]);

// 줄거리에 나와야 하는 항목. 하나라도 걱정되는 쪽으로 붙으면 맞은 거예요
const EXPECT: [string, string[]][] = [
  ["식사량", ["식사량", "식사기능·치아"]], ["우울", ["기분·정서"]], ["낙상", ["거동·낙상", "통증·질병"]], ["고립", ["가족·사회관계", "기분·정서"]],
  ["기억력", ["기억·인지"]], ["한파", ["주거·안전", "가족·사회관계", "식사량", "경제·생활여건"]], ["음주", ["복약·음주"]], ["물건", ["위생·일상생활", "주거·안전"]],
];
const alarmed = (r: TagResult, item: string) => r.변화한_점.some((c) => c.항목 === item && c.방향 === "나빠짐") || ["주의", "나쁨"].includes(r.상태[item]?.값);
const urgent = (r: TagResult) => r.체크해야_할_점.flatMap((c) => c.긴급);
const worse = (r: TagResult) => r.변화한_점.filter((c) => c.방향 === "나빠짐").map((c) => c.항목);

const little = new Set([...story.values()].filter((s) => s.줄거리유형 === "경계형" && s.줄거리.includes("원래")).map((s) => s.사례번호)); // 원래 적게 드시는 분은 소량이 평소라 식사량을 채점하지 않아요

type Test = { 묶음: string; v: Row; 맞나: (r: TagResult) => boolean; 바라는것: string };
const tests: Test[] = [];
const last = (id: string) => byPerson.get(id)?.filter((v) => v.방식 === "방문").at(-1);
const people = (kind: string, what = "") => [...story.values()].filter((s) => s.줄거리유형 === kind && s.줄거리.includes(what)).map((s) => s.사례번호);
const add = (묶음: string, list: (Row | undefined)[], 바라는것: string, 맞나: Test["맞나"]) => { for (const v of list) if (v) tests.push({ 묶음, v, 바라는것, 맞나 }); };

add("긴급", visits.filter((v) => v.긴급 === "예"), "긴급을 붙임", (r) => urgent(r).some((u) => ["사고(부상·입원)", "급격한 건강악화"].includes(u)));
for (const [word, items] of EXPECT) add(`나빠지는 분: ${word}`, people("변화형", word).map(last).filter((v) => v && v.일자 >= story.get(v.사례번호)!.달라지기_시작한_날), `${items.join(" 또는 ")}이(가) 걱정되는 쪽`, (r) => items.some((i) => alarmed(r, i)));
add("원래 그런 분", people("경계형", "원래").map(last), "나빠짐을 안 붙임", (r) => !worse(r).length);
add("한 번만 튄 분", people("경계형", "한 번").map(last), "나빠짐을 안 붙임", (r) => !worse(r).length);
add("회복한 분", people("회복형").map(last), "나빠짐과 긴급을 안 붙임", (r) => !worse(r).length && !urgent(r).length);
add("평소 같은 분 (방문)", pick(people("안정형"), 16).map(last), "나빠짐과 긴급을 안 붙임", (r) => !worse(r).length && !urgent(r).length);
add("평소 같은 분 (전화)", pick(people("안정형"), 25).filter((_, i) => i % 3 === 0).map((id) => byPerson.get(id)?.filter((v) => v.방식 === "전화").at(-1)), "나빠짐과 긴급을 안 붙임", (r) => !worse(r).length && !urgent(r).length);
for (const [value, n] of [["소량", 12], ["많음", 10]] as const) add(`식사량 ${value}`, pick(visits.filter((v) => v.식사량 === value && v.일자 <= END && !little.has(v.사례번호)), n), value, (r) => r.식사량.양.값 === value);

const out: Row[] = [];
const score = new Map<string, [number, number]>();
const meal = { 같음: 0, 전체: 0 };
const hit = (name: string, ok: boolean) => { const s = score.get(name) ?? [0, 0]; score.set(name, [s[0] + Number(ok), s[1] + 1]); };
const list = tests.filter((t) => !only || only.split(",").includes(t.v.사례번호));
console.log(`시험 ${list.length}개를 시작해요.`);
let skipped = 0, down = 0;
for (const t of list) {
  const { v } = t;
  const all = byPerson.get(v.사례번호) ?? [];
  const before = all.filter((x) => x.일자 < v.일자).slice(-6);
  const usual = person.get(v.사례번호)!.평소.split(/,\s*/).filter(Boolean);
  const raw = await tagMemo(tags, { memo: v.메모, usual, history: before.map((x) => ({ 방문일: x.일자, 방식: x.방식, 메모: x.메모 })), visitDate: v.일자, method: v.방식 }, {
    key: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL, baseUrl: process.env.GEMINI_BASE_URL,
  }).catch((e: Error) => e);
  if (raw instanceof Error) {
    skipped++;
    console.log(`[건너뜀] ${t.묶음} ${v.사례번호} ${v.일자}: ${raw.message}`);
    if (++down >= 5) { console.log("다섯 번 이어서 안 돼서 멈춰요. 하루 한도를 다 썼을 수 있어요."); break; }
    continue;
  }
  down = 0;
  const checked = validate(raw, v.메모, tags);
  const r = compareWithPast(checked.result, [], v.방식, tags);
  const ok = t.맞나(r);
  hit(t.묶음, ok);
  const got = r.식사량.양.값 === tags.비어있을때 ? "" : r.식사량.양.값;
  if (v.식사량 && !little.has(v.사례번호)) { meal.전체++; if (got === v.식사량) meal.같음++; } // 빈칸은 양을 알 수 없다는 뜻이라 세지 않아요
  const said = Object.entries(r.상태).filter(([, s]) => s.값 !== tags.비어있을때).map(([k, s]) => `${k} ${s.값}`).join(", ");
  out.push({
    묶음: t.묶음, 사례번호: v.사례번호, 일자: v.일자, 방식: v.방식, 결과: ok ? "맞음" : "다름", 바라는것: t.바라는것, 메모: v.메모, 통화_상대_AI: r.통화_상대,
    식사량_더미: v.식사량, 식사량_AI: got, 끼니_AI: r.식사량.끼니.값, 상태_AI: said, 변화한점_AI: r.변화한_점.map((c) => `${c.항목} ${c.방향}: ${c.내용}`).join(" / "),
    체크할점_AI: r.체크해야_할_점.map((c) => `${c.항목}: ${c.할_일}`).join(" / "), 긴급_AI: urgent(r).join(", "), 되묻는_긴급: checked.urgentHints.join(", "), 신호_AI: r.체크해야_할_점.map((c) => c.신호).filter(Boolean).join(", "), 업무내용_AI: r.업무내용, 뺀_것: checked.issues.join(" / "),
  });
  await new Promise((done) => setTimeout(done, 5000)); // 무료 한도를 넘지 않게 쉬어요
}
const file = `${new Date().toLocaleDateString("sv-SE")}_더미_태그시험_${range}${only && "_일부"}.csv`;
if (out.length) writeFileSync(file, "﻿" + [Object.keys(out[0]), ...out.map((o) => Object.values(o))].map((r) => r.map((x) => `"${x.replaceAll('"', '""')}"`).join(",")).join("\r\n"));
for (const [name, [ok, n]] of score) console.log(`${name}: ${n}개 중 ${ok}개`);
console.log(`식사량이 더미와 같은 것: ${meal.전체}개 중 ${meal.같음}개`);
console.log(`전체: ${out.length}개 중 ${out.filter((o) => o.결과 === "맞음").length}개 맞음, 건너뜀 ${skipped}개. 저장: ${file}`);
