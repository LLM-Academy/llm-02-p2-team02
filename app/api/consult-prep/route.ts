// 상담 준비 질문 (채은 점수표 8절) — [상담 준비]를 누를 때마다 새로 만들어요. DB에 저장하지 않아요.
// GET /api/consult-prep?elderId=E-001 → { 상태, 질문: [{ 질문, 근거: { 기록번호, 일자, 방식, 원문 } }], 안내 }
import { connection } from "next/server";
import { errorResponse } from "@/lib/errors.ts";
import { consultDeps } from "@/lib/server/aiDb.ts";
import { consultPrep } from "@/lib/server/consultPrep.ts";

export async function GET(request: Request) {
  await connection(); // 누를 때마다 새로 (try 밖에 둬야 빌드 때 오류로 잡히지 않아요)
  try {
    const elderId = new URL(request.url).searchParams.get("elderId") ?? "";
    return Response.json(await consultPrep(elderId, consultDeps), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return errorResponse(e);
  }
}
