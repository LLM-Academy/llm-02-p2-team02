// 생활지원사에게 확인 요청 (같은 어르신·같은 주제는 열린 요청 하나만 → 409) (lib/api.ts sendCheckRequest)
import { errorResponse } from "@/lib/errors.ts";
import { addCheckRequest } from "@/lib/server/actions.ts";
import { bodyOf, ok } from "@/lib/server/sw.ts";

export async function POST(request: Request) {
  try {
    await addCheckRequest(await bodyOf(request));
    return ok();
  } catch (e) {
    return errorResponse(e);
  }
}
