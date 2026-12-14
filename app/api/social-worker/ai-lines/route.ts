// 오늘의 목록 AI 한 줄 채우기 (채은 점수표 7절) → DB "오늘의목록"."AI한줄" = { 문장, 기록번호, 만든시각 }
// POST /api/social-worker/ai-lines → { 만듦, 그대로, 실패, 기록없음, 남음, 프롬프트 }
// - 읽은 가장 최근 기록번호가 저장된 것과 같으면 다시 만들지 않아요. 대시보드(GET)는 저장된 문장만 읽어요 (ranking.ts aiText)
// - 오늘의목록 줄은 대시보드를 한 번 연 뒤에 생겨요. 그 뒤 이 주소를 부르면 돼요 (아침 만들기 · 새 기록이 들어온 뒤)
import { connection } from "next/server";
import { errorResponse } from "@/lib/errors.ts";
import { lineDeps } from "@/lib/server/aiDb.ts";
import { refreshAiLines } from "@/lib/server/aiLine.ts";

export async function POST() {
  await connection();
  try {
    return Response.json(await refreshAiLines(lineDeps()), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return errorResponse(e);
  }
}
