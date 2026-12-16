// 긴급 처리 결과 (null = 되돌리기). 오분류가 아니면 제13호 초안을 AI 없이 만들어 둬요 (lib/api.ts setEmergencyStatus)
import { errorResponse } from "@/lib/errors.ts";
import { setStatus } from "@/lib/server/emergency.ts";
import { bodyOf, ok } from "@/lib/server/sw.ts";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { status } = await bodyOf(request);
    await setStatus((await params).id, status ?? null);
    return ok();
  } catch (e) {
    return errorResponse(e);
  }
}
