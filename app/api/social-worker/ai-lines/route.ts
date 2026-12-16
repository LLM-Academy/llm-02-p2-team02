// 오늘의 목록 AI 한 줄 채우기 (채은 점수표 7절) → DB "오늘의목록"."AI한줄" = { 문장, 기록번호, 만든시각 }
// - 보통은 대시보드를 열 때 저절로 만들어요 (lib/server/dashboard.ts · 첫 화면 8명 중 새 기록이 들어온 분).
// - 이 주소는 손으로 다시 만들 때 써요. POST /api/social-worker/ai-lines            → 오늘 첫 화면 8명
//                                       POST /api/social-worker/ai-lines?elderId=E-169 → 그 한 분만 (오늘의목록에 줄이 있어야 해요)
// → { 만듦, 빈칸, 그대로, 실패, 기록없음, 남음, 프롬프트, 문장: { 사례번호: 저장한 JSON } }
import { connection } from "next/server";
import { errorResponse } from "@/lib/errors.ts";
import { lineDeps } from "@/lib/server/aiDb.ts";
import { refreshAiLines } from "@/lib/server/aiLine.ts";
import { todayIso } from "@/lib/server/sw.ts";

export async function POST(request: Request) {
  await connection();
  try {
    const elderId = new URL(request.url).searchParams.get("elderId") || undefined;
    return Response.json(await refreshAiLines(lineDeps(todayIso(), undefined, elderId)), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return errorResponse(e);
  }
}
