// 견본 어르신 12주 메모를 진짜 제미나이에 넣어 보고, 태그 구조 6절 표와 비교해요.
// 실행: npm run sample
import { readFileSync } from "node:fs";
import { tagMemo } from "../lib/gemini.ts";
import type { TagConfig } from "../lib/tags.ts";
import { validate } from "../lib/validate.ts";

const read = (p: string) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const tags: TagConfig = read("../config/tags.json");
const elder = read("../data/E-001.json");

// 주: [양, 끼니, 상태]
const expected: [string, string, Record<string, string>][] = [
  ["많음", "거르지 않음", { "복약·음주": "양호", "기분·정서": "양호", "가족·사회관계": "양호" }],
  ["보통", "거르지 않음", { "통증·질병": "주의", "거동·낙상": "양호", "가족·사회관계": "양호" }],
  ["보통", "거르지 않음", { "복약·음주": "양호", "주거·안전": "양호" }],
  ["보통", "거르지 않음", {}],
  ["보통", "거르지 않음", { "통증·질병": "양호", "가족·사회관계": "양호" }],
  ["보통", "거르지 않음", { "통증·질병": "주의", "가족·사회관계": "양호" }],
  ["보통", "거르지 않음", { "가족·사회관계": "양호" }],
  ["보통", "거르지 않음", { "기분·정서": "양호", "복약·음주": "양호", "가족·사회관계": "양호" }],
  ["보통", "거르지 않음", { "식사기능·치아": "주의" }],
  ["소량", "거르지 않음", { "식사기능·치아": "주의", "가족·사회관계": "주의" }],
  ["소량", "거름", { "식사기능·치아": "나쁨", "가족·사회관계": "주의", "기분·정서": "주의" }],
  ["소량", "거르지 않음", { "식사기능·치아": "나쁨", "복약·음주": "나쁨", "통증·질병": "나쁨" }],
];

let same = 0, total = 0;
for (const [i, v] of elder.견본_방문.entries()) {
  const history = elder.견본_방문.slice(Math.max(0, i - 2), i);
  const raw = await tagMemo(tags, { memo: v.메모, usual: elder.평소, history, visitDate: v.방문일 }, {
    key: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL, baseUrl: process.env.GEMINI_BASE_URL,
  }).catch((e: Error) => e);
  if (raw instanceof Error) {
    console.log(`${v.주}주 건너뜀: ${raw.message}`);
    continue;
  }
  const { result, issues, urgentHints } = validate(raw, v.메모, tags);
  const [amount, meal, state] = expected[i];
  const pairs: [string, string, string][] = [
    ["양", amount, result.식사량.양.값],
    ["끼니", meal, result.식사량.끼니.값],
    ...tags.상태.소분류.map((s): [string, string, string] => [s.이름, state[s.이름] ?? tags.비어있을때, result.상태[s.이름].값]),
  ];
  const wrong = pairs.filter(([, want, got]) => want !== got);
  total += pairs.length;
  same += pairs.length - wrong.length;
  console.log(`${v.주}주 ${wrong.length ? "" : "모두 같음"}`);
  for (const [name, want, got] of wrong) console.log(`   ${name}: 문서는 ${want}, AI는 ${got}`);
  if (issues.length) console.log(`   뺀 것: ${issues.join(" / ")}`);
  if (urgentHints.length) console.log(`   긴급 확인: ${urgentHints.join(", ")}`);
  console.log(`   업무내용: ${result.업무내용}`);
  await new Promise((r) => setTimeout(r, 5000)); // 무료 한도를 넘지 않게 쉬어요
}
console.log(`\n태그 ${total}개 중 ${same}개가 문서와 같아요.`);
