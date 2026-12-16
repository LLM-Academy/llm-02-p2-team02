// 오늘의 목록 아래 "오래 이어진 분" 줄 (채은 점수표 4절 · B 요구사항 버전 3 B절, 2단계 2-12 #240)
// 첫 화면 8명 밖이면서 한 항목이 4주 연속 나빠진 분. 순위가 높은 분부터 최대 3명. 점수와 순위는 바꾸지 않아요
export const LONG = { weeks: 4, max: 3 }; // 설정값

type Streak = { 항목: string; 주: number };
/** ranked = 지금 목록에 있는 분 (순위 순서, [확인함]·[이번 주 제외]로 빠진 분은 이미 뺀 것) · firstN = 첫 화면 인원 */
export function longRunners(ranked: string[], firstN: number, streaksOf: (id: string) => Streak[]): { id: string; items: string[] }[] {
  return ranked.slice(firstN).map((id) => ({ id, items: streaksOf(id).filter((s) => s.주 >= LONG.weeks).map((s) => s.항목) }))
    .filter((x) => x.items.length > 0).slice(0, LONG.max);
}
