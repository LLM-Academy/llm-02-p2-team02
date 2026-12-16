// 생활지원사 화면용 어르신 목록 (재훈 음성 에이전트의 listElders · recentHistory → 화면 모양 lib/types.ts Elder)
// DB(Cloudflare D1) 설정이 있으면 DB의 어르신, 없으면 견본 E-001 한 분이에요. 모두 가상이에요.
import { connection } from "next/server";
import { hasDatabase, runSql } from "@/lib/d1.ts";
import { listElders } from "@/lib/elders.ts";
import { errorResponse } from "@/lib/errors.ts";
import { recentHistory } from "@/lib/records.ts";
import type { Elder, Meal } from "@/lib/types";
import { MISSED } from "@/lib/worklog.ts";
import { WEEK_PLAN, weekPlans, type PlanRow, type WeekPlan } from "@/lib/weekPlan.ts";

const MEALS: Meal[] = ["소량", "보통", "많음"];
/** 이 화면을 쓰는 생활지원사. 로그인이 생기기 전까지는 한 분이에요 (예시 모드 화면의 DEMO_WORKER 와 같은 값, 더미데이터 W-01 담당 15명) */
const CAREGIVER_ID = "W-01";
const md = (iso: string) => { const [, m, d] = iso.split("-"); return `${+m}/${+d}`; };
const MISSED_DAYS = 14; // [못 만났어요] 기록은 최근 2주만 붙여요

type Missed = { eid: string; day: string; way: string | null; safe: string };
/** [못 만났어요] 기록: 메모가 비어 있어서 recentHistory 가 건너뛰어요. 따로 읽어서 화면 모양 "(못 만남 · 전화) 전화 안 받음"으로 붙여요 */
async function missedOf(ids: string[], before: string): Promise<Map<string, Missed[]>> {
  const by = new Map<string, Missed[]>();
  if (!ids.length || !hasDatabase()) return by;
  const since = new Date(Date.parse(`${before}T00:00:00Z`) - MISSED_DAYS * 86_400_000).toISOString().slice(0, 10);
  const rows = await runSql<Missed>(
    `SELECT "사례번호" AS eid, "일자" AS day, "방식" AS way, "안전확인_결과" AS safe FROM "방문기록"
     WHERE "사례번호" IN (SELECT value FROM json_each(?1)) AND "일자" >= ?2 AND "일자" < ?3 AND coalesce("메모", '') = ''
       AND "안전확인_결과" IN (SELECT value FROM json_each(?4))
     ORDER BY "일자", "저장시각"`,
    [JSON.stringify(ids), since, before, JSON.stringify([...new Set(Object.values(MISSED).flat())])]);
  for (const r of rows) by.set(r.eid, [...(by.get(r.eid) ?? []), r]);
  return by;
}

/** 주마다 안부확인 횟수 (제공계획 · lib/weekPlan.ts). DB가 없거나 줄이 없으면 그분은 null */
async function plansOf(ids: string[]): Promise<Map<string, WeekPlan>> {
  if (!ids.length || !hasDatabase()) return new Map();
  return weekPlans(await runSql<PlanRow>(
    `SELECT "사례번호", "소분류", "횟수" FROM "제공계획"
     WHERE "사례번호" IN (SELECT value FROM json_each(?1)) AND "대분류" = ?2 AND "중분류" = ?3 AND "주기" = ?4 AND "소분류" IN (?5, ?6)`,
    [JSON.stringify(ids), WEEK_PLAN.대분류, WEEK_PLAN.중분류, WEEK_PLAN.주기, WEEK_PLAN.방문, WEEK_PLAN.전화]));
}

/** 방문인지 전화인지 (이번 주 계획 숫자를 세는 데 써요 · 없으면 칸을 빼요) */
const isWay = (v: unknown): v is "방문" | "전화" => v === "방문" || v === "전화";

export async function GET() {
  await connection(); // 열 때마다 새로 읽어요 (try 밖에 둬야 빌드 때 오류로 잡히지 않아요)
  try {
    const tomorrow = new Date(Date.now() + 9 * 3_600_000 + 86_400_000).toISOString().slice(0, 10); // 오늘 기록까지 넣으려고 "내일보다 앞" (한국 날짜 기준)
    const all = await listElders();
    const mine = all.filter((e) => e.생활지원사 === CAREGIVER_ID);
    const elders = hasDatabase() ? mine : all; // DB가 없을 때의 견본은 그대로
    const missed = await missedOf(elders.map((e) => e.사례번호), tomorrow).catch((e) => { console.error("못 만난 기록을 읽지 못했어요.", e); return new Map<string, Missed[]>(); });
    const plans = await plansOf(elders.map((e) => e.사례번호)).catch((e) => { console.error("제공계획을 읽지 못했어요.", e); return new Map<string, WeekPlan>(); });
    const out: Elder[] = [];
    // DB에 한꺼번에 많이 보내지 않게 6분씩 읽어요
    for (let i = 0; i < elders.length; i += 6) {
      out.push(...await Promise.all(elders.slice(i, i + 6).map(async (e): Promise<Elder> => {
        const { history } = await recentHistory(e, tomorrow, 8);
        return {
          id: e.사례번호,
          name: e.이름,
          worker: e.생활지원사,
          group: e.돌봄군 === "중점돌봄군" ? "중점" : "일반",
          dong: e.동 ?? "",
          ...(e.구 && { gu: e.구 }), ...(e.나이 && { age: e.나이 }), ...(e.성별 && { sex: e.성별 }),
          records: [
            ...history.map((h) => {
              const 양 = (h.태그 as { 식사량?: Record<string, { 값?: string }> } | undefined)?.식사량?.양?.값;
              return { day: h.방문일, meal: MEALS.includes(양 as Meal) ? (양 as Meal) : null, text: h.메모, ...(isWay(h.방식) && { way: h.방식 }) };
            }),
            ...(missed.get(e.사례번호) ?? []).map((m) => ({ day: m.day, meal: null, text: `(못 만남 · ${m.way ?? "기록"}) ${m.safe}`, ...(isWay(m.way) && { way: m.way }) })),
          ].sort((a, b) => a.day.localeCompare(b.day)).slice(-8).map(({ day, ...r }) => ({ date: md(day), ...r })), // 같은 날이면 메모 기록 다음에 못 만난 기록
          lastNote: "",
          cause: null,
          yesterdayRank: null,
          weekPlan: plans.get(e.사례번호) ?? null,
          samples: e.견본_방문.map((v) => ({ label: `견본 ${v.주}주 (${v.방문일})`, text: v.메모 })),
        };
      })));
    }
    return Response.json(out);
  } catch (e) {
    return errorResponse(e);
  }
}
