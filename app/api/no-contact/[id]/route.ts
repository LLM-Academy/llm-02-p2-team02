// 연락 안 됨 줄 처리: 간접 확인됨 / 연락 두절 (null = 되돌리기) (lib/api.ts settleNoContact)
import { errorResponse } from "@/lib/errors.ts";
import { settleNoContact } from "@/lib/server/actions.ts";
import { bodyOf, ok } from "@/lib/server/sw.ts";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await settleNoContact((await params).id, await bodyOf(request));
    return ok();
  } catch (e) {
    return errorResponse(e);
  }
}
