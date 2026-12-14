// 오늘의 목록 피드백: 확인 / 수정 / 무시 (null = 되돌리기) (lib/api.ts sendFeedback)
import { errorResponse } from "@/lib/errors.ts";
import { saveFeedback } from "@/lib/server/actions.ts";
import { bodyOf, ok } from "@/lib/server/sw.ts";

export async function POST(request: Request) {
  try {
    await saveFeedback(await bodyOf(request));
    return ok();
  } catch (e) {
    return errorResponse(e);
  }
}
