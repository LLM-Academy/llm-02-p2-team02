// 상담 준비 (채은 점수표 8절 · GET /api/consult-prep?elderId=E-001)
// - [상담 준비]를 누를 때마다 새로 만들고 DB에 저장하지 않아요.
// - 최근 4주에 달라진 기록이 없으면 AI를 부르지 않아요.
// - 근거 원문은 실제 기록에 있는 글자인지 서버에서 확인하고, 아니면 그 질문을 버려요.
// - 쓰지 않는 낱말(aiCore BANNED)이 든 질문도 버려요 (채은 12/14).
import { UserError } from "../errors.ts";
import { AI_SET, changed, checkBasis, hasBanned, latest, promptFrom, recordsText, SCHEMA, textOf, type AiRec, type AskAi, type Basis } from "./aiCore.ts";

export type ConsultPrep =
  | { 상태: "있음"; 질문: { 질문: string; 근거: Basis }[]; 안내: null }
  | { 상태: "달라진 기록 없음"; 질문: []; 안내: string }
  | { 상태: "만들지 못함"; 질문: []; 안내: string };

export const NO_CHANGE = "최근 4주에 달라진 기록이 없어요";
export const FAILED = "질문을 만들지 못했어요. 최근 기록을 봐 주세요";

export type ConsultDeps = {
  /** 어르신 서비스 상태와 처리 전 긴급이 있는지 (담당이 아니면 UserError 404) */
  elder: (id: string) => Promise<{ 서비스상태: string; 긴급: boolean }>;
  /** 최근 AI_SET.days 일 기록 */
  records: (id: string) => Promise<AiRec[]>;
  /** config/prompts/consult-prep.md 글 그대로 (없으면 null) */
  prompt: () => Promise<string | null>;
  ask: AskAi;
};

export async function consultPrep(elderId: string, deps: ConsultDeps): Promise<ConsultPrep> {
  const e = await deps.elder(elderId);
  if (e.서비스상태 !== "서비스중") throw new UserError("서비스중인 분만 상담 준비를 할 수 있어요.", 409);
  if (e.긴급) throw new UserError("긴급 칸에 있는 분이에요. 긴급 처리를 먼저 해 주세요.", 409);

  const recs = latest(await deps.records(elderId));
  if (!recs.some(changed)) return { 상태: "달라진 기록 없음", 질문: [], 안내: NO_CHANGE };
  const fail = (why: string): ConsultPrep => { console.error(`상담 준비 실패 (${elderId}): ${why}`); return { 상태: "만들지 못함", 질문: [], 안내: FAILED }; };

  const system = promptFrom(await deps.prompt());
  if (!system) return fail("프롬프트가 아직 없어요 (config/prompts/consult-prep.md)");
  let raw: unknown;
  try {
    raw = await deps.ask({ system, user: recordsText(recs) }, SCHEMA.consult);
  } catch (err) {
    return fail(err instanceof Error ? err.message : String(err)); // 한도(429)·연결 실패·답 못 읽음 모두
  }

  const list = (raw as { 질문?: unknown } | null)?.질문;
  const out: { 질문: string; 근거: Basis }[] = [];
  for (const x of Array.isArray(list) ? list : []) {
    const item = x as { 질문?: unknown; 기록번호?: unknown; 원문?: unknown } | null;
    const 질문 = textOf(item?.질문, AI_SET.questionMax), 근거 = checkBasis(recs, item?.기록번호, item?.원문);
    if (질문 && 근거 && !hasBanned(질문) && !out.some((o) => o.질문 === 질문)) out.push({ 질문, 근거 });
    if (out.length >= AI_SET.consultMax) break;
  }
  return out.length ? { 상태: "있음", 질문: out, 안내: null } : fail("근거가 맞는 질문이 없어요");
}
