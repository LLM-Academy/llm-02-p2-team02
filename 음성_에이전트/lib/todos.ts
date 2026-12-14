import { hasDatabase, runSql } from "./d1.ts";

// 방문 전 알림 (에이전트 A 세부단계 9단계, 담당: 신은혜)
// 생활지원사가 어르신을 고르면, 메모를 남기기 전에 지난 기록에서 "다음 방문 때 확인하자"고 남긴 일을 보여 줘요.
// - 재료는 DB의 "남은할일" 보기예요. 언제 빠지는지(그 항목 이야기가 다음 기록에 나오면 빠짐, 기타는 다음 방문 때 빠짐)는
//   그 보기가 정해요 (태그 구조.md 4절). 여기서는 누가 = "다음 방문 확인"인 줄만 골라요.
// - AI는 부르지 않아요 (정채은님 A-8-1).

export const NEXT_VISIT = "다음 방문 확인";

// lib/compare.ts(이재훈님)가 "확인 안 됨" 줄 끝에 붙이는 말과 같아야 해요
const UNCHECKED = "이번에 확인 안 됨";

/** 놓침: 그 뒤 방문에서 이 항목 이야기가 안 나와 "확인 안 됨"이 남은 날 */
export type Todo = { 일자: string; 항목: string; 할_일: string; 놓침?: string };

/** 같은 항목의 앞선 할 일이 있으면 "확인 안 됨" 줄은 따로 보여 주지 않고 그 할 일에 꼬리표로 붙여요 (12/14 신은혜 결정, 방식 A).
 *  같은 항목이라도 할 일이 다른 줄끼리는 합치지 않아요. 앞선 할 일이 없으면 "확인 안 됨" 줄을 그대로 보여 줘요. */
export function mergeMissed(todos: Todo[]): Todo[] {
  const out: Todo[] = [];
  for (const t of todos) {
    const earlier = t.할_일.includes(UNCHECKED) ? out.filter((o) => o.항목 === t.항목 && !o.할_일.includes(UNCHECKED)) : [];
    if (!earlier.length) out.push({ ...t });
    else for (const o of earlier) o.놓침 = t.일자;
  }
  return out;
}

/** 이 어르신의 아직 안 끝난 "다음 방문 확인" 일. 오래된 것부터 보여 줘요. DB가 없으면 빈 목록이에요. */
export async function nextVisitTodos(elderId: string): Promise<Todo[]> {
  if (!hasDatabase()) return [];
  const rows = await runSql<{ 일자: string; 항목: string | null; 할_일: string | null }>(
    `SELECT "일자", "항목", "할_일" FROM "남은할일"
     WHERE "사례번호" = ?1 AND "누가" = ?2
     ORDER BY "일자", "기록번호", "순서"`,
    [elderId, NEXT_VISIT],
  );
  return mergeMissed(rows
    .filter((r) => r.할_일?.trim())
    .map((r) => ({ 일자: r.일자, 항목: r.항목 ?? "기타", 할_일: r.할_일!.trim() })));
}
