// 연계 추천 [채택]·[거절]·[연계 끝남] → DB "연계" 표 (lib/api.ts saveLinks)
import { errorResponse } from "@/lib/errors.ts";
import { saveLinks } from "@/lib/server/links.ts";
import { bodyOf, ok } from "@/lib/server/sw.ts";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await saveLinks((await params).id, await bodyOf(request));
    return ok();
  } catch (e) {
    return errorResponse(e);
  }
}
