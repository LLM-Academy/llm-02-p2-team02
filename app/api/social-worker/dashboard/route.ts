// 전담복지사 화면: 긴급 · 오늘의 목록 · 어르신 기록을 한 번에 (lib/api.ts getDashboard)
// 오늘의 목록은 읽을 때마다 기록으로 다시 계산하고, DB "오늘의목록"에는 바뀐 줄만 써요 (lib/server/ranking.ts)
import { connection } from "next/server";
import { errorResponse } from "@/lib/errors.ts";
import { buildDashboard } from "@/lib/server/dashboard.ts";

export async function GET() {
  await connection(); // 열 때마다 새로 읽어요 (try 밖에 둬야 빌드 때 오류로 잡히지 않아요)
  try {
    const { db, writes } = await buildDashboard();
    return Response.json(db, { headers: { "Cache-Control": "no-store", "X-Today-Writes": String(writes) } });
  } catch (e) {
    return errorResponse(e);
  }
}
