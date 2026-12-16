// 채은 AI 기능 3개를 실제 DB·제미나이·프롬프트 파일과 잇는 곳 (계산은 aiCore · consultPrep · aiLine · linkCard)
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ask } from "@/lib/gemini.ts";
import { AI_SET, type AiRec, type AskAi } from "./aiCore.ts";
import type { ConsultDeps } from "./consultPrep.ts";
import type { LineDeps, LineRow } from "./aiLine.ts";
import type { LinkDeps } from "./linkCard.ts";
import { addDaysIso, ownElder, q, SW_ID, todayIso, TOP_N } from "./sw.ts";

/** 프롬프트 파일 (채은님 글을 그대로 넣는 곳) */
export const PROMPT_FILES = { consult: "consult-prep.md", line: "today-line.md", link: "link-card.md" } as const;
const prompt = (name: string) => () =>
  readFile(path.join(process.cwd(), "config", "prompts", name), "utf8").catch(() => null);

/** 제미나이 부르기 (lib/gemini.ts 그대로 · 모델은 GEMINI_MODEL, 없으면 gemini-3.5-flash-lite) */
const gemini = (agent: string): AskAi => (p, schema) =>
  ask(p, schema, { key: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL, baseUrl: process.env.GEMINI_BASE_URL, agent });

type RecRow = { 기록번호: string; 일자: string; 방식: string | null; 메모: string | null; 저장시각: string };
type TagRow = { k: "c" | "k" | "f"; rid: string; a: string | null; b: string | null; t: string | null };

/** 어르신 한 분의 최근 AI_SET.days 일 기록 + 기록마다 달라진 점·챙길 일 */
export async function readRecords(id: string, today = todayIso()): Promise<AiRec[]> {
  const from = addDaysIso(today, -(AI_SET.days - 1));
  const [recs, tags] = await Promise.all([
    q<RecRow>(`SELECT "기록번호", "일자", "방식", "메모", "저장시각" FROM "방문기록" WHERE "사례번호" = ?1 AND "일자" BETWEEN ?2 AND ?3
      ORDER BY "일자", "저장시각"`, [id, from, today]),
    q<TagRow>(`SELECT 'c' AS k, "기록번호" AS rid, "항목" AS a, "방향" AS b, "내용" AS t FROM "변화한점"
        WHERE "사례번호" = ?1 AND "일자" BETWEEN ?2 AND ?3 AND coalesce("방향", '') <> ''
      UNION ALL SELECT 'k', "기록번호", "항목", CASE WHEN coalesce("긴급", '') <> '' OR "신호" = '자기방임 의심' THEN '민감' END, coalesce(nullif("할_일", ''), "근거") FROM "체크할점"
        WHERE "사례번호" = ?1 AND "일자" BETWEEN ?2 AND ?3
      UNION ALL SELECT 'f', "기록번호", '거동·낙상', "낙상", NULL FROM "상태"
        WHERE "사례번호" = ?1 AND "일자" BETWEEN ?2 AND ?3 AND "소분류" = '거동·낙상' AND "낙상" IN ('휘청', '넘어짐')`, [id, from, today]),
  ]);
  return recs.map((r) => {
    const mine = tags.filter((t) => t.rid === r.기록번호);
    return {
      기록번호: r.기록번호, 일자: r.일자, 방식: r.방식 === "방문" || r.방식 === "전화" ? r.방식 : null, 메모: r.메모 ?? "", 저장시각: r.저장시각,
      변화: mine.filter((t) => t.k !== "k").map((t) => ({ 항목: t.a ?? "", 글: `${t.a ?? ""} ${t.b ?? ""}${t.t ? `: ${t.t}` : ""}`.trim() })),
      체크: mine.filter((t) => t.k === "k").map((t) => `${t.a ?? "기타"}: ${t.t ?? ""}`),
      민감: mine.filter((t) => t.k === "k" && t.b === "민감").map((t) => t.a ?? "기타"),
    };
  });
}

export const consultDeps: ConsultDeps = {
  elder: async (id) => {
    const e = await ownElder(id);
    const [g] = await q<{ n: number }>(`SELECT count(*) AS n FROM "긴급" WHERE "사례번호" = ?1 AND "처리결과" IS NULL`, [id]);
    return { 서비스상태: e.서비스상태, 긴급: Number(g?.n) > 0 };
  },
  records: (id) => readRecords(id),
  prompt: prompt(PROMPT_FILES.consult),
  ask: gemini("상담준비"),
};

/** AI 한 줄 연결. rows 를 주면 그 줄만 (대시보드: 첫 화면 8명 중 새 기록이 들어온 분), 없으면 오늘 줄을 DB에서 읽어요 (첫 화면 8명 · elderId 를 주면 순위와 상관없이 그 한 분만) */
export const lineDeps = (today = todayIso(), rows?: LineRow[], elderId?: string): LineDeps => ({
  rows: async () => rows ?? q<LineRow>(`SELECT x."사례번호", x."순위", x."이유", x."근거", x."AI한줄" FROM "오늘의목록" x
    JOIN "어르신" e ON e."사례번호" = x."사례번호" AND e."담당_전담복지사" = ?1
    WHERE x."날짜" = ?2 AND (CASE WHEN ?3 IS NULL THEN x."순위" <= ?4 ELSE x."사례번호" = ?3 END)`, [SW_ID, today, elderId ?? null, TOP_N]),
  records: (id) => readRecords(id, today),
  prompt: prompt(PROMPT_FILES.line),
  ask: gemini("AI한줄"),
  save: async (id, json) => { await q(`UPDATE "오늘의목록" SET "AI한줄" = ?3 WHERE "날짜" = ?1 AND "사례번호" = ?2`, [today, id, json]); },
});

export const linkDeps: LinkDeps = {
  elder: async (id) => {
    const e = await ownElder(id); // 담당이 아니면 404
    const [x] = await q<{ 평소: string | null; 대상자군: string | null }>(`SELECT "평소", "대상자군" FROM "어르신" WHERE "사례번호" = ?1`, [id]);
    return { 서비스상태: e.서비스상태, 평소: x?.평소 ?? null, 돌봄군: x?.대상자군 ?? null };
  },
  records: (id) => readRecords(id),
  prompt: prompt(PROMPT_FILES.link),
  ask: gemini("연계추천"),
};
