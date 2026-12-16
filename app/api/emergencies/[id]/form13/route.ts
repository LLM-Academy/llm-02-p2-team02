// 제13호 초안을 고친 내용 저장. 제출은 사람이 직접 해요 (제출 API는 만들지 않아요) (lib/api.ts saveForm13)
import { errorResponse } from "@/lib/errors.ts";
import { saveForm13 } from "@/lib/server/emergency.ts";
import { bodyOf, ok } from "@/lib/server/sw.ts";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { form, checked } = await bodyOf(request);
    await saveForm13((await params).id, form, checked);
    return ok();
  } catch (e) {
    return errorResponse(e);
  }
}
