// 오늘의 목록 AI 한 줄 (채은 점수표 7절 · 12/14 요청) → DB "오늘의목록"."AI한줄" = { 문장, 기록번호, 만든시각 }
// - 대시보드를 열 때, 첫 화면 8명 중 새 기록이 들어온 분만 만들어요 (dashboard.ts). 기록번호가 같으면 다시 안 만들어요.
// - AI에게는 "달라진 점"만 보내요 (메모·챙길 일 빼고, 긴급·자기방임 의심이 붙은 항목 줄도 빼요 · aiCore changesText)
// - 문장이 빈칸이거나, 40자를 넘거나, 쓰지 않는 낱말이 들면 빈칸("")으로 기록번호와 함께 저장해요 (다시 부르지 않게)
// - AI가 실패하면 쓰지 않아요 (다음에 다시). 화면에는 문장만 가요 (ranking.ts aiText · 빈칸이면 숨김)
import { AI_SET, changesText, hasBanned, latest, promptFrom, SCHEMA, type AiRec, type AskAi } from "./aiCore.ts";

export type AiLine = { 문장: string; 기록번호: string; 만든시각: string };
/** 오늘의목록 한 줄 중 여기서 쓰는 칸 */
export type LineRow = { 사례번호: string; 순위: number; 이유: string; 근거: string | null; AI한줄?: string | null };

export type LineDeps = {
  rows: () => Promise<LineRow[]>; // 오늘 날짜 줄 (부르는 쪽이 첫 화면 8명 등으로 골라서 줘요)
  records: (id: string) => Promise<AiRec[]>; // 최근 AI_SET.days 일 기록
  prompt: () => Promise<string | null>; // config/prompts/today-line.md 글 그대로
  ask: AskAi;
  save: (id: string, json: string) => Promise<void>; // "AI한줄" 칸 쓰기
  now?: () => string;
};

/** 저장된 AI한줄에서 기록번호. 모양이 다르면 null */
export function lineRecord(v: string | null | undefined): string | null {
  try { const id = (JSON.parse(v ?? "null") as Partial<AiLine> | null)?.기록번호; return typeof id === "string" ? id : null; } catch { return null; }
}

/** AI 답 → 저장할 문장. 빈칸·40자 넘음·쓰지 않는 낱말이면 "" */
export function lineText(raw: unknown): string {
  const v = (raw as { 문장?: unknown } | null)?.문장;
  if (typeof v !== "string") throw new Error("문장 칸이 없어요");
  const t = v.trim();
  return t.length > AI_SET.lineMax || hasBanned(t) ? "" : t;
}

export type LineResult = { 만듦: number; 빈칸: number; 그대로: number; 실패: number; 기록없음: number; 남음: number; 프롬프트: boolean; 문장: Record<string, string> };

/** 줄마다 AI 한 줄을 채워요. 순위 위에서부터, 한 번에 batch 명까지 (나란히 불러요) */
export async function refreshAiLines(deps: LineDeps, batch: number = AI_SET.lineBatch): Promise<LineResult> {
  const out: LineResult = { 만듦: 0, 빈칸: 0, 그대로: 0, 실패: 0, 기록없음: 0, 남음: 0, 프롬프트: true, 문장: {} };
  const system = promptFrom(await deps.prompt());
  const now = deps.now ?? (() => new Date().toISOString());
  const save = async (id: string, 문장: string, 기록번호: string) => {
    const json = JSON.stringify({ 문장, 기록번호, 만든시각: now() } satisfies AiLine);
    await deps.save(id, json);
    out.문장[id] = json;
    if (문장) out.만듦++; else out.빈칸++;
  };
  let calls = 0;
  const jobs: Promise<void>[] = [];
  for (const row of [...(await deps.rows())].sort((a, b) => a.순위 - b.순위)) {
    const recs = latest(await deps.records(row.사례번호));
    const last = recs.at(-1);
    if (!last) { out.기록없음++; continue; }
    if (lineRecord(row.AI한줄) === last.기록번호) { out.그대로++; continue; }
    const data = changesText(recs);
    if (!data) { await save(row.사례번호, "", last.기록번호); continue; } // 보낼 달라진 점이 없으면 부르지 않고 빈칸
    if (!system) { out.프롬프트 = false; out.실패++; continue; } // 프롬프트가 아직 없으면 부르지 않아요
    if (calls >= batch) { out.남음++; continue; }
    calls++;
    jobs.push((async () => {
      try {
        const raw = await deps.ask({ system, user: `<오늘의_목록_이유>${row.이유}</오늘의_목록_이유>\n${data}` }, SCHEMA.line);
        await save(row.사례번호, lineText(raw), last.기록번호);
      } catch (err) {
        console.error(`AI 한 줄 실패 (${row.사례번호}):`, err instanceof Error ? err.message : err);
        out.실패++;
      }
    })());
  }
  await Promise.all(jobs);
  return out;
}
