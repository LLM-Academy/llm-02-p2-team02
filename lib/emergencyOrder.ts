// 긴급을 보여 주는 순서 (재훈 12/16): 생명이 위험할 수 있는 종류 먼저, 그 안에서는 보고 기한이 오래 지난 것 먼저
// 종류 11가지는 lib/mock.ts EMERGENCY_TYPES. 어느 종류를 먼저 볼지는 팀이 바꿀 수 있게 여기 한 곳에만 적어요
//   급격한 건강악화 = 의식이 흐림·쓰러짐·숨쉬기 어려움·마비 (config/tags.json)
export const LIFE_FIRST = ["자살 시도", "자살 관련 표현", "급격한 건강악화", "실종", "재난"];

/** "사고(부상·입원);급격한 건강악화"처럼 종류가 여러 개면 생명이 위험한 종류를 대표로, 나머지는 also로 */
export function splitTypes(text: string): { type: string; also?: string[] } {
  const all = [...new Set(text.split(";").map((t) => t.trim()).filter(Boolean))];
  const type = all.find((t) => LIFE_FIRST.includes(t)) ?? all[0] ?? text, also = all.filter((t) => t !== type);
  return { type, ...(also.length ? { also } : {}) };
}

type Em = { type: string; at: string }; // at "12/11 10:42"
/** daysSince: 그 날짜부터 며칠 지났는지. 유선·서류 보고 기한은 모두 들어온 날부터 세서, 먼저 들어온 것이 기한도 더 지났어요 */
export function sortEmergencies<T extends Em>(list: T[], daysSince: (md: string) => number): T[] {
  const late = (x: T) => daysSince(x.at.split(" ")[0]), hm = (x: T) => x.at.split(" ")[1] ?? "";
  return [...list].sort((a, b) => Number(LIFE_FIRST.includes(b.type)) - Number(LIFE_FIRST.includes(a.type)) || late(b) - late(a) || hm(a).localeCompare(hm(b)));
}
/** 종류별 건수, 받은 순서대로: "학대 의심 2 · 연락 두절 1" */
export function countTypes(list: Em[]): string {
  const n = new Map<string, number>();
  for (const x of list) n.set(x.type, (n.get(x.type) ?? 0) + 1);
  return [...n].map(([t, k]) => `${t} ${k}`).join(" · ");
}
