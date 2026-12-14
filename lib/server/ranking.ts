// 오늘의 목록: 점수 계산은 score.ts (채은 점수표 12/14), 여기는 DB "오늘의목록"과 맞추기와 화면 모양으로 바꾸기
// - 순위는 읽을 때마다 기록으로 계산하고, DB "오늘의목록"에는 바뀐 줄만 써요 (D1 무료 쓰기 한도 하루 10만 줄).
import type { Meal, TodayItem } from "@/lib/types";
import { q, TOP_N, UP_STEPS } from "./sw.ts";
export { scoreAll } from "./score.ts";

/** 서버가 읽은 방문기록 한 건 (meal = AI 값 · 화면 기록 칸에 써요) */
export type Rec = {
  id: string; eid: string; day: string; time: string; way: "방문" | "전화" | null; text: string;
  meal: Meal | null; log: string | null; safe: string | null; saved: string;
};
export type Ranked = { elderId: string; rank: number; score: number | null; reason: string; evidence: string; recordId: string; tags: string };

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
    row.AI한줄 = s.AI한줄 ?? null; // AI 한 줄은 이 계산이 쓰지 않아요 (dashboard.ts fillAiLines 가 따로 써요). 읽은 값만 넘겨요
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

/** DB "AI한줄" JSON { 문장, 기록번호, 만든시각 } 에서 문장만 (채은 점수표 7절). 없거나 모양이 다르면 null */
export function aiText(v: string | null | undefined): string | null {
  if (!v) return null;
  try {
    const t = (JSON.parse(v) as { 문장?: unknown } | null)?.문장;
    return typeof t === "string" && t.trim() ? t.trim() : null;
  } catch { return null; }
}

/** DB 줄 → 화면 TodayItem. ↑ 방금 올라옴 / ● 새로 들어옴은 이전순위로 정해요 (● 다시 들어옴은 피드백을 보고 대시보드에서 붙여요)
 *  ai: AI 한 줄 문장 (혜림 화면 TodayItem.ai?: string) · 없으면 칸을 빼요 (화면이 숨겨요) */
export function toItem(s: Stored): TodayItem {
  const ai = aiText(s.AI한줄);
  const prev = s.이전순위, rank = s.순위;
  const up = prev != null && (prev - rank >= UP_STEPS || (prev > TOP_N && rank <= TOP_N));
  return {
    elderId: s.사례번호, rank, score: s.점수, reason: s.이유, evidence: s.근거 ?? "", yesterdayRank: null, prevRank: prev, ...(ai ? { ai } : {}),
    ...(prev == null ? { fresh: hm(s.만든시각) } : {}), ...(up ? { up: hm(s.만든시각) } : {}),
  };
}
