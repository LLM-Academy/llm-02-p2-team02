// 오늘의 목록 AI 한 줄 (채은 점수표 7절) → DB "오늘의목록"."AI한줄" = { 문장, 기록번호, 만든시각 }
// - 기록번호 = 그때 읽은 가장 최근 기록. 같으면 다시 만들지 않아요 (제미나이 아끼기)
// - 실패하면 쓰지 않아요 (전에 있던 문장이 있으면 그대로 둬요). 화면에는 문장만 가요 (ranking.ts aiText)
import { AI_SET, latest, promptFrom, recordsText, SCHEMA, textOf, type AiRec, type AskAi } from "./aiCore.ts";

export type AiLine = { 문장: string; 기록번호: string; 만든시각: string };
/** 오늘의목록 한 줄 중 여기서 쓰는 칸 */
export type LineRow = { 사례번호: string; 순위: number; 이유: string; 근거: string | null; AI한줄?: string | null };

export type LineDeps = {
  rows: () => Promise<LineRow[]>; // 오늘 날짜 줄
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

export type LineResult = { 만듦: number; 그대로: number; 실패: number; 기록없음: number; 남음: number; 프롬프트: boolean };

/** 오늘의 목록 줄마다 AI 한 줄을 채워요. 순위 위에서부터, 한 번에 AI_SET.lineBatch 명까지 */
export async function refreshAiLines(deps: LineDeps, batch: number = AI_SET.lineBatch): Promise<LineResult> {
  const out: LineResult = { 만듦: 0, 그대로: 0, 실패: 0, 기록없음: 0, 남음: 0, 프롬프트: true };
  const system = promptFrom(await deps.prompt());
  const now = deps.now ?? (() => new Date().toISOString());
  let calls = 0, stop = false; // 한도(429)에 걸리면 남은 분은 다음에
  for (const row of [...(await deps.rows())].sort((a, b) => a.순위 - b.순위)) {
    const recs = latest(await deps.records(row.사례번호));
    const last = recs.at(-1);
    if (!last) { out.기록없음++; continue; }
    if (lineRecord(row.AI한줄) === last.기록번호) { out.그대로++; continue; }
    if (!system) { out.프롬프트 = false; out.실패++; continue; } // 프롬프트가 아직 없으면 부르지 않아요
    if (stop || calls >= batch) { out.남음++; continue; }
    calls++;
    try {
      const user = `<오늘의_목록_이유>${row.이유}${row.근거 ? ` · 근거 "${row.근거}"` : ""}</오늘의_목록_이유>\n${recordsText(recs)}`;
      const raw = await deps.ask({ system, user }, SCHEMA.line);
      const 문장 = textOf((raw as { 문장?: unknown } | null)?.문장, AI_SET.lineMax);
      if (!문장) throw new Error("문장이 비었거나 너무 길어요");
      const line: AiLine = { 문장, 기록번호: last.기록번호, 만든시각: now() };
      await deps.save(row.사례번호, JSON.stringify(line));
      out.만듦++;
    } catch (err) {
      console.error(`AI 한 줄 실패 (${row.사례번호}):`, err instanceof Error ? err.message : err);
      out.실패++;
      if ((err as { status?: number } | null)?.status === 429) stop = true;
    }
  }
  return out;
}
