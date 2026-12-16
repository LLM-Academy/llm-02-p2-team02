// 방문 전 알림 (신은혜 12/14 요청 · 만든 사람 권혜림) — 생활지원사가 맡은 어르신들의 아직 안 끝난 "다음 방문 확인" 할 일
// - 주소: GET /api/caregiver-todos → CaregiverTodo[] (app/api/caregiver-todos/route.ts)
// - 재료는 DB의 "남은할일" 보기예요 (음성_에이전트/db/태그_표.sql). 언제 끝나는지는 그 보기가 정해요 (태그 구조.md 4절).
// - 규칙은 음성_에이전트/lib/todos.ts 의 mergeMissed 그대로예요 (PR #6, 12/14 신은혜 결정). 오래된 할 일도 숨기지 않아요.
// - AI는 부르지 않아요. DB만 읽어요.
// DB를 부르는 함수(run)는 밖에서 받아요 → 시험에서는 가짜 DB를 끼워요 (tests/caregiverTodos.test.ts)

type Param = string | number | null;
export type Run = <Row>(sql: string, params: Param[]) => Promise<Row[]>;
/** 화면에 보내는 한 줄. missed: 그 뒤 방문에서 확인하지 못한 날 (있을 때만) */
export type CaregiverTodo = { elderId: string; date: string; topic: string; text: string; missed?: string };
export type TodoDeps = { run: Run; workerId: string };

export const NEXT_VISIT = "다음 방문 확인";
// lib/compare.ts(이재훈님)가 "확인 안 됨" 줄 끝에 붙이는 말과 같아야 해요
const UNCHECKED = "이번에 확인 안 됨";

/** DB 일자 "2026-12-14" → 화면 날짜 "12/14" */
const md = (day: string) => { const [, m, d] = day.slice(0, 10).split("-"); return m && d ? `${+m}/${+d}` : day; };

type Todo = { 일자: string; 항목: string; 할_일: string; 놓침?: string };
/** 같은 어르신·같은 항목의 앞선 할 일이 있으면 "확인 안 됨" 줄은 따로 보여 주지 않고 그 할 일에 꼬리표(놓친 날짜)로 붙여요.
 *  같은 항목이라도 할 일이 다른 줄끼리는 합치지 않아요. 앞선 할 일이 없으면 "확인 안 됨" 줄을 그대로 보여 줘요. (음성_에이전트/lib/todos.ts 와 같아요) */
export function mergeMissed(todos: Todo[]): Todo[] {
  const out: Todo[] = [];
  for (const t of todos) {
    const earlier = t.할_일.includes(UNCHECKED) ? out.filter((o) => o.항목 === t.항목 && !o.할_일.includes(UNCHECKED)) : [];
    if (!earlier.length) out.push({ ...t });
    else for (const o of earlier) o.놓침 = t.일자;
  }
  return out;
}

/** 이 생활지원사가 맡은 어르신들의 아직 안 끝난 "다음 방문 확인" 일 (어르신별로 오래된 것부터) */
export async function openTodos(deps: TodoDeps): Promise<CaregiverTodo[]> {
  const rows = await deps.run<{ 사례번호: string; 일자: string; 항목: string | null; 할_일: string | null }>(
    `SELECT t."사례번호", t."일자", t."항목", t."할_일"
     FROM "남은할일" t JOIN "어르신" e ON e."사례번호" = t."사례번호" AND e."담당_생활지원사" = ?1
     WHERE t."누가" = ?2
     ORDER BY t."사례번호", t."일자", t."기록번호", t."순서"`,
    [deps.workerId, NEXT_VISIT]);
  const byElder = new Map<string, Todo[]>();
  for (const r of rows) {
    if (!r.할_일?.trim()) continue; // 할 일이 빈 줄은 빼요
    const list = byElder.get(r.사례번호) ?? [];
    list.push({ 일자: r.일자, 항목: r.항목?.trim() || "기타", 할_일: r.할_일.trim() });
    byElder.set(r.사례번호, list);
  }
  return [...byElder].flatMap(([elderId, list]) => mergeMissed(list).map((t) => ({
    elderId, date: md(t.일자), topic: t.항목, text: t.할_일, ...(t.놓침 ? { missed: md(t.놓침) } : {}),
  })));
}
