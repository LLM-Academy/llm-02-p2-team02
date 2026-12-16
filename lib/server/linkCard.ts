// 연계 추천 카드 문장 (서비스 목표 · 상세내용) — 화면 SocialWorkerApp.tsx linkCard 의 "AI 문장 자리"에 들어갈 글
// - 카드 종류(LinkKind)는 지금처럼 화면이 규칙(lib/links.ts planFor)으로 정해요. AI는 그 카드의 문장만 써요.
// - [연계 추천 보기]를 누를 때 카드마다 부르고, DB에 저장하지 않아요 (상담 준비와 같은 방식). 채택하면 lib/server/links.ts 가 연계 표에 남겨요.
// - 장기요양 카드는 AI를 부르지 않아요. 쓰지 않는 낱말(aiCore BANNED)이 들면 "AI 문장 없음" (채은 12/14)
// - 근거 원문은 실제 기록에 있는 글자인지 확인하고, 틀리면 근거만 빼요 (문장은 둬요. 카드 아래 근거 기록 줄이 따로 있어요).
import { UserError } from "../errors.ts";
import { F7, type LinkKind } from "../links.ts";
import { AI_SET, checkBasis, hasBanned, latest, promptFrom, recordsText, SCHEMA, textOf, type AiRec, type AskAi, type Basis } from "./aiCore.ts";

export type LinkText =
  | { 상태: "있음"; 서비스_목표: string; 상세내용: string; 근거: Basis | null; 안내: null }
  | { 상태: "기록 없음" | "만들지 못함"; 서비스_목표: null; 상세내용: null; 근거: null; 안내: string };

export const LINK_NO_RECORD = "최근 4주 기록이 없어요";
export const LINK_FAILED = "AI 문장 없음 — 근거 기록 보기"; // 화면 카드에 미리 적혀 있던 실패 문구

export const LINK_KINDS = Object.keys(F7) as LinkKind[];
export const isLinkKind = (k: unknown): k is LinkKind => typeof k === "string" && (LINK_KINDS as string[]).includes(k);

export type LinkDeps = {
  elder: (id: string) => Promise<{ 서비스상태: string; 평소: string | null; 돌봄군: string | null }>;
  records: (id: string) => Promise<AiRec[]>;
  prompt: () => Promise<string | null>; // config/prompts/link-card.md 글 그대로
  ask: AskAi;
};

export async function linkText(elderId: string, kind: LinkKind, cause: string, deps: LinkDeps): Promise<LinkText> {
  const e = await deps.elder(elderId);
  if (kind === "장기요양") return { 상태: "만들지 못함", 서비스_목표: null, 상세내용: null, 근거: null, 안내: LINK_FAILED }; // AI를 부르지 않아요
  if (e.서비스상태 !== "서비스중") throw new UserError("서비스중인 분만 연계 추천을 볼 수 있어요.", 409);
  const recs = latest(await deps.records(elderId));
  if (!recs.length) return { 상태: "기록 없음", 서비스_목표: null, 상세내용: null, 근거: null, 안내: LINK_NO_RECORD };
  const fail = (why: string): LinkText => {
    console.error(`연계 카드 문장 실패 (${elderId} ${kind}): ${why}`);
    return { 상태: "만들지 못함", 서비스_목표: null, 상세내용: null, 근거: null, 안내: LINK_FAILED };
  };

  const system = promptFrom(await deps.prompt());
  if (!system) return fail("프롬프트가 아직 없어요 (config/prompts/link-card.md)");
  const safe = (t: string) => t.replace(/["<>]/g, ""); // 자료 칸 안에 표시 글자가 끼지 않게
  const user = `<연계_카드 종류="${kind}" 제7호="${F7[kind]}" 이유="${safe(cause)}" 돌봄군="${e.돌봄군 ?? ""}">
어르신의 평소: ${safe(e.평소 ?? "(없음)")}
</연계_카드>
${recordsText(recs)}`;
  let raw: unknown;
  try {
    raw = await deps.ask({ system, user }, SCHEMA.link);
  } catch (err) {
    return fail(err instanceof Error ? err.message : String(err));
  }
  const a = (raw ?? {}) as { 서비스_목표?: unknown; 상세내용?: unknown; 기록번호?: unknown; 원문?: unknown };
  const goal = textOf(a.서비스_목표, AI_SET.goalMax), detail = textOf(a.상세내용, AI_SET.detailMax);
  if (!goal || !detail) return fail("서비스 목표나 상세내용이 비었거나 너무 길어요");
  if (hasBanned(`${goal} ${detail}`)) return fail("쓰지 않는 낱말이 들었어요");
  return { 상태: "있음", 서비스_목표: goal, 상세내용: detail, 근거: checkBasis(recs, a.기록번호, a.원문), 안내: null };
}
