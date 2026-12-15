// 소식 칸 [재개]: 서비스중으로 (입원이면 "퇴원 후 상황" 한 줄) (lib/api.ts resumeService)
import { errorResponse } from "@/lib/errors.ts";
import { resume } from "@/lib/server/actions.ts";
import { bodyOf, ok } from "@/lib/server/sw.ts";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await resume((await params).id, await bodyOf(request));
    return ok();
  } catch (e) {
    return errorResponse(e);
  }
}
