// 생활지원사 첫 화면 "이번 주": 제공계획 표의 주마다 안부확인 횟수 → Elder.weekPlan { 방문, 전화 } (혜림 12/15)
// 제공계획 줄: 대분류 "안전지원" · 중분류 "안부확인 서비스" · 소분류 "방문 안부확인"/"전화 안부확인" · 주기 "주" 의 "횟수"
// DB를 부르지 않는 계산만 여기 있어요 (tests/weekPlan.test.ts). 읽는 SQL은 app/api/elders/route.ts

export const WEEK_PLAN = { 대분류: "안전지원", 중분류: "안부확인 서비스", 주기: "주", 방문: "방문 안부확인", 전화: "전화 안부확인" } as const;

export type PlanRow = { 사례번호: string; 소분류: string | null; 횟수: number | null };
export type WeekPlan = { 방문: number; 전화: number };

/** 어르신마다 { 방문, 전화 }. 두 줄 다 없으면 null, 한 줄만 있으면 없는 쪽은 0 */
export function weekPlans(rows: PlanRow[]): Map<string, WeekPlan> {
  const out = new Map<string, WeekPlan>();
  for (const r of rows) {
    const way = r.소분류 === WEEK_PLAN.방문 ? "방문" : r.소분류 === WEEK_PLAN.전화 ? "전화" : null;
    if (!way) continue;
    const p = out.get(r.사례번호) ?? { 방문: 0, 전화: 0 };
    p[way] += Math.max(0, Number(r.횟수) || 0);
    out.set(r.사례번호, p);
  }
  return out;
}
