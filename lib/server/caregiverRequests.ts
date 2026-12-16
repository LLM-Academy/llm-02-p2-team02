// 생활지원사 화면의 확인 요청 (신은혜 12/14) — 전담복지사가 보낸 요청을 생활지원사가 보고, 답해요
// - 보기:   GET  /api/caregiver-requests                      → 열린 요청 목록 (lib/types.ts CheckRequest[] 모양)
// - 답하기: POST /api/caregiver-requests { elderId, topic, text } → 답을 넣고 요청을 닫아요. 남은 열린 요청 목록을 돌려줘요
// 요청 보내기(POST /api/check-requests)와 답 보여 주기(전담복지사 대시보드)는 재훈 님이 만든 그대로예요.
// 답은 확인요청 표의 "답변"·"답변시각" 칸에만 넣어요. 변화한점 "이유"에도 넣을지는 아직 미정이에요 (은혜·채은이 정할 일).
// DB를 부르는 함수(run)는 밖에서 받아요 → 시험에서는 가짜 DB를 끼워요 (tests/caregiverRequests.test.ts)
import { UserError } from "../errors.ts";

type Param = string | number | null;
export type Run = <Row>(sql: string, params: Param[]) => Promise<Row[]>;
export type CheckRequest = { elderId: string; topic: string; note: string; date: string };
export type ReqDeps = {
  run: Run;
  /** 이 화면을 쓰는 생활지원사 (지금은 W-01 한 분) */
  workerId: string;
  /** 지금 시각 (세계 표준시 ISO) */
  now: () => string;
  /** 요청이 아니라 전담복지사가 남긴 기록인 주제 (sw.ts NOTE_TOPICS) → 목록에서 빼고, 답도 받지 않아요 */
  notes: string[];
};

const MAX_ANSWER = 300; // 답 글자 수 한도

/** DB 시각(세계 표준시) → 화면 날짜 "12/14" (한국 날짜). sw.ts 의 md(dayOf(...)) 와 같은 계산이에요 */
const dateOf = (iso: string) => {
  const [, m, d] = new Date(Date.parse(iso) + 9 * 3_600_000).toISOString().slice(0, 10).split("-");
  return `${+m}/${+d}`;
};

/** 다리 ①: 이 생활지원사가 맡은 어르신에게 온, 아직 답하지 않은 요청 (먼저 온 것부터) */
export async function openRequests(deps: ReqDeps): Promise<CheckRequest[]> {
  const rows = await deps.run<{ elderId: string; topic: string; note: string; at: string }>(
    `SELECT r."사례번호" AS elderId, r."주제" AS topic, coalesce(r."메모", '') AS note, r."요청시각" AS at
     FROM "확인요청" r JOIN "어르신" e ON e."사례번호" = r."사례번호" AND e."담당_생활지원사" = ?1
     WHERE r."상태" = '열림' AND r."주제" NOT IN (SELECT value FROM json_each(?2))
     ORDER BY r."요청시각", r."요청번호"`,
    [deps.workerId, JSON.stringify(deps.notes)]);
  return rows.map((r) => ({ elderId: r.elderId, topic: r.topic, note: r.note, date: dateOf(r.at) }));
}

/** 다리 ②: 요청에 답해요. 답을 넣고 요청을 닫은 뒤, 남은 열린 요청 목록을 돌려줘요 */
export async function answerRequest(deps: ReqDeps, body: Record<string, unknown>): Promise<CheckRequest[]> {
  const { elderId, topic, text } = body;
  if (typeof elderId !== "string" || !/^[A-Za-z0-9-]{1,20}$/.test(elderId)) throw new UserError("어르신을 찾지 못했어요.", 404);
  if (typeof topic !== "string" || !topic.trim() || topic.length > 30) throw new UserError("요청 주제가 맞지 않아요.", 400);
  if (deps.notes.includes(topic)) throw new UserError("이 주제는 답하는 요청이 아니에요.", 400);
  if (typeof text !== "string" || !text.trim()) throw new UserError("답을 골라 주거나 적어 주세요.", 400);
  if (text.length > MAX_ANSWER) throw new UserError(`답은 ${MAX_ANSWER}자까지 적을 수 있어요.`, 400);

  // 이 생활지원사가 맡은 어르신인지 먼저 봐요 (아니면 있는지 없는지도 알려 주지 않아요)
  const [mine] = await deps.run<{ 사례번호: string }>(
    `SELECT "사례번호" FROM "어르신" WHERE "사례번호" = ?1 AND "담당_생활지원사" = ?2`, [elderId, deps.workerId]);
  if (!mine) throw new UserError("어르신을 찾지 못했어요.", 404);

  const done = await deps.run<{ 요청번호: string }>(
    `UPDATE "확인요청" SET "상태" = '닫힘', "답변" = ?3, "답변시각" = ?4
     WHERE "사례번호" = ?1 AND "주제" = ?2 AND "상태" = '열림'
     RETURNING "요청번호"`,
    [elderId, topic, text.trim(), deps.now()]);
  if (!done.length) throw new UserError("이미 답했거나 없는 요청이에요. 화면을 새로 열어 주세요.", 409);
  return openRequests(deps);
}
