// 처리 전 긴급 가운데 가장 늦게 들어온 시각만 알려 줘요 (12/16). 전담복지사 화면이 15초마다 물어보고, 새로 들어왔을 때만 전체를 다시 읽어요.
// "긴급" 표만 봐서 한 번에 몇십 줄만 읽어요 (DB 읽기 한도)
import { connection } from "next/server";
import { errorResponse } from "@/lib/errors.ts";
import { q } from "@/lib/server/sw.ts";

export async function GET() {
  await connection(); // 열 때마다 새로 읽어요 (try 밖에 둬야 빌드 때 오류로 잡히지 않아요)
  try {
    const [row] = await q<{ at: string | null }>(`SELECT MAX("등록시각") AS at FROM "긴급" WHERE "처리결과" IS NULL`);
    return Response.json({ at: row?.at ?? "" }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return errorResponse(e);
  }
}
