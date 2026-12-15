// 학대 의심 카드 [신고함]: 누가·언제 남겨요. 다시 누르면 지워요 (lib/api.ts reportEmergency)
import { errorResponse } from "@/lib/errors.ts";
import { toggleReport } from "@/lib/server/emergency.ts";
import { ok } from "@/lib/server/sw.ts";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await toggleReport((await params).id);
    return ok();
  } catch (e) {
    return errorResponse(e);
  }
}
