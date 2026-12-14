import { hasDatabase, runSql } from "./d1.ts";

// 방문 전 알림 (에이전트 A 세부단계 9단계, 담당: 신은혜)
// 생활지원사가 어르신을 고르면, 메모를 남기기 전에 지난 기록에서 "다음 방문 때 확인하자"고 남긴 일을 보여 줘요.
// - 재료는 DB의 "남은할일" 보기예요. 언제 빠지는지(그 항목 이야기가 다음 기록에 나오면 빠짐, 기타는 다음 방문 때 빠짐)는
//   그 보기가 정해요 (태그 구조.md 4절). 여기서는 누가 = "다음 방문 확인"인 줄만 골라요.
// - AI는 부르지 않아요 (정채은님 A-8-1).

export const NEXT_VISIT = "다음 방문 확인";

export type Todo = { 일자: string; 항목: string; 할_일: string };

/** 이 어르신의 아직 안 끝난 "다음 방문 확인" 일. 오래된 것부터 보여 줘요. DB가 없으면 빈 목록이에요. */
export async function nextVisitTodos(elderId: string): Promise<Todo[]> {
  if (!hasDatabase()) return [];
  const rows = await runSql<{ 일자: string; 항목: string | null; 할_일: string | null }>(
    `SELECT "일자", "항목", "할_일" FROM "남은할일"
     WHERE "사례번호" = ?1 AND "누가" = ?2
     ORDER BY "일자", "기록번호", "순서"`,
    [elderId, NEXT_VISIT],
  );
  return rows
    .filter((r) => r.할_일?.trim())
    .map((r) => ({ 일자: r.일자, 항목: r.항목 ?? "기타", 할_일: r.할_일!.trim() }));
}
