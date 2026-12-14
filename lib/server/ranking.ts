// 오늘의 목록 (B 요구사항 버전 2 · 채은 2단계 무게) — lib/mock.ts 의 mealSignal · rowOf · order 를 서버로 옮겼어요.
// - 식사량은 AI가 붙인 값(방문기록 "식사량_자세히" → 양.값)만 써요. 해나 님 "식사량" 칸은 안 써요 (팀 결정).
// - 점수 = 기본 무게 3 × 이어진 주 배수 (1주 ×1, 2주 ×3, 3주 ×4, 4주 ×5). 최근 4주를 달력 주(월~일)로 세고,
//   식사량 기록이 없는 주는 건너뛰고, "소량"이 없는 주가 나오면 끊겨요. 점수가 같으면 중점돌봄군이 위.
// - 순위는 읽을 때마다 기록으로 계산하고, DB "오늘의목록"에는 바뀐 줄만 써요 (D1 무료 쓰기 한도 하루 10만 줄).
import type { Meal, TodayItem } from "@/lib/types";
import { MEAL_BASE, md, q, TOP_N, UP_STEPS, WEEK_MUL, weekNo } from "./sw.ts";

/** 서버가 읽은 방문기록 한 건 (meal = AI 값) */
export type Rec = {
  id: string; eid: string; day: string; time: string; way: "방문" | "전화" | null; text: string;
  meal: Meal | null; log: string | null; safe: string | null; saved: string;
};
export type Ranked = { elderId: string; rank: number; score: number; reason: string; evidence: string; recordId: string; tags: string };

const cutText = (t: string, n: number) => (t.length <= n ? t : `${t.slice(0, n).trimEnd()}…`);

/** 평소 식사량: "소량"을 뺀 값 중 가장 많은 것 */
export const usualMeal = (recs: Rec[]) => {
  const c: Record<string, number> = {};
  recs.forEach((r) => { if (r.meal && r.meal !== "소량") c[r.meal] = (c[r.meal] || 0) + 1; });
  return Object.keys(c).sort((a, b) => c[b] - c[a])[0] || null;
};

/** 식사량 신호 (recs는 오래된 것부터) */
export function mealSignal(recs: Rec[], today: string) {
  const meals = recs.filter((r) => r.meal && r.day <= today), cw = weekNo(today);
  let n = 0, since = "", last: Rec | undefined;
  for (let w = cw; w > cw - 4; w--) {
    const inW = meals.filter((r) => weekNo(r.day) === w);
    if (!inW.length) continue;
    const lows = inW.filter((r) => r.meal === "소량");
    if (!lows.length) break;
    n++; since = lows[0].day; last = last ?? lows[lows.length - 1];
  }
  return n && last ? { weeks: n, since, score: MEAL_BASE * WEEK_MUL[n], last, usual: usualMeal(recs) } : null;
}

type ElderLite = { id: string; group: "중점" | "일반"; newcomer: boolean };

/** 서비스중인 분만 줄을 만들고 순서를 매겨요 */
export function rankToday(elders: ElderLite[], recsOf: (id: string) => Rec[], today: string): Ranked[] {
  const rows = elders.flatMap((e) => {
    const s = mealSignal(recsOf(e.id), today); if (!s) return [];
    const us = s.usual ? `, 평소: ${s.usual}` : "";
    return [{
      elderId: e.id, rank: 0, score: s.score, recordId: s.last.id, focus: e.group === "중점" ? 1 : 0,
      tags: [e.group === "중점" ? "중점" : "", e.newcomer ? "새" : ""].filter(Boolean).join(";"),
      reason: s.weeks >= 2 ? `식사량 ${s.weeks}주 연속 "소량" (${md(s.since)}부터${us})` : `식사량 "소량" (${md(s.since)}${us})`,
      evidence: `근거: ${md(s.last.day)} ${s.last.way ?? "기록"} "${cutText(s.last.text, 48)}"`,
    }];
  });
  return rows
    .sort((a, b) => b.score - a.score || b.focus - a.focus || a.elderId.localeCompare(b.elderId))
    .map(({ focus: _, ...x }, i) => ({ ...x, rank: i + 1 }));
}

/** DB "오늘의목록" 한 줄 */
export type Stored = { 사례번호: string; 순위: number; 점수: number | null; 이유: string; 근거: string | null; 기록번호: string | null; 꼬리표: string | null; 이전순위: number | null; 만든시각: string; AI한줄?: string | null };

const hm = (iso: string) => new Date(Date.parse(iso) + 9 * 3_600_000).toISOString().slice(11, 16);

/**
 * 계산한 순위를 오늘 날짜 줄과 맞춰요. 바뀐 줄만 써요.
 * - 오늘 처음 만들 때(오늘 줄이 하나도 없을 때): 신호 있는 분만 넣어요. 이전순위 = 지금 순위 (아침에 만든 줄이라 표시 없음)
 * - 그 뒤: 순위·점수·이유·근거가 바뀐 분만 고쳐요. 순위가 바뀌면 이전순위 = 고치기 전 순위
 *   새로 들어온 분은 이전순위 빈칸(● 새로 들어옴), 신호가 없어진 분은 오늘 줄을 지워요
 */
export async function syncToday(today: string, ranked: Ranked[], stored: Stored[]) {
  const first = stored.length === 0, now = new Date().toISOString();
  const old = new Map(stored.map((s) => [s.사례번호, s]));
  const keep = new Set(ranked.map((r) => r.elderId));
  const writes: Stored[] = [];
  const merged: Stored[] = ranked.map((r) => {
    const s = old.get(r.elderId);
    const row: Stored = { 사례번호: r.elderId, 순위: r.rank, 점수: r.score, 이유: r.reason, 근거: r.evidence, 기록번호: r.recordId, 꼬리표: r.tags || null, 이전순위: null, 만든시각: now };
    if (!s) { row.이전순위 = first ? r.rank : null; writes.push(row); return row; }
    row.AI한줄 = s.AI한줄 ?? null; // AI 한 줄은 이 계산이 쓰지 않아요 (비서 2가 따로 써요). 읽은 값만 넘겨요
    const moved = s.순위 !== r.rank;
    const same = !moved && s.점수 === r.score && s.이유 === r.reason && s.근거 === r.evidence && s.기록번호 === r.recordId && (s.꼬리표 ?? null) === row.꼬리표;
    if (same) return s;
    row.이전순위 = moved ? s.순위 : s.이전순위;
    if (!moved) row.만든시각 = s.만든시각; // 순위가 그대로면 "올라옴" 시각을 바꾸지 않아요
    writes.push(row);
    return row;
  });
  const gone = stored.filter((s) => !keep.has(s.사례번호)).map((s) => s.사례번호);

  if (writes.length) await q(
    `INSERT INTO "오늘의목록" ("날짜", "사례번호", "순위", "점수", "이유", "근거", "기록번호", "꼬리표", "이전순위", "만든시각")
     SELECT ?1, j.value ->> '$.사례번호', j.value ->> '$.순위', j.value ->> '$.점수', j.value ->> '$.이유', j.value ->> '$.근거',
       j.value ->> '$.기록번호', j.value ->> '$.꼬리표', j.value ->> '$.이전순위', j.value ->> '$.만든시각'
     FROM json_each(?2) j WHERE true
     ON CONFLICT ("날짜", "사례번호") DO UPDATE SET "순위" = excluded."순위", "점수" = excluded."점수", "이유" = excluded."이유", "근거" = excluded."근거",
       "기록번호" = excluded."기록번호", "꼬리표" = excluded."꼬리표", "이전순위" = excluded."이전순위", "만든시각" = excluded."만든시각"`,
    [today, JSON.stringify(writes)]);
  if (gone.length) await q(`DELETE FROM "오늘의목록" WHERE "날짜" = ?1 AND "사례번호" IN (SELECT value FROM json_each(?2))`, [today, JSON.stringify(gone)]);
  return { rows: merged, writes: writes.length + gone.length, first };
}

/** DB "AI한줄"(JSON: 문장 + 읽은 기록번호 + 만든 시각)에서 문장만. 없거나 모양이 다르면 null
 *  문장 칸 이름이 아직 정해지지 않아서 "문장"·"한줄"·"text" 중 있는 것을 써요 (채은님 확인 필요) */
export function aiText(v: string | null | undefined): string | null {
  if (!v) return null;
  try {
    const j: unknown = JSON.parse(v);
    const t = typeof j === "string" ? j : j && typeof j === "object" ? ["문장", "한줄", "text"].map((k) => (j as Record<string, unknown>)[k]).find((x) => typeof x === "string") : null;
    return typeof t === "string" && t.trim() ? t.trim() : null;
  } catch { return null; }
}

/** DB 줄 → 화면 TodayItem. ↑ 방금 올라옴 / ● 새로 들어옴은 이전순위로 정해요 (● 다시 들어옴은 피드백을 보고 대시보드에서 붙여요)
 *  ai: AI 한 줄 문장 (혜림 화면 TodayItem.ai) · 없으면 null */
export function toItem(s: Stored): TodayItem & { ai: string | null } {
  const prev = s.이전순위, rank = s.순위;
  const up = prev != null && (prev - rank >= UP_STEPS || (prev > TOP_N && rank <= TOP_N));
  return {
    elderId: s.사례번호, rank, score: s.점수, reason: s.이유, evidence: s.근거 ?? "", yesterdayRank: null, prevRank: prev, ai: aiText(s.AI한줄),
    ...(prev == null ? { fresh: hm(s.만든시각) } : {}), ...(up ? { up: hm(s.만든시각) } : {}),
  };
}
