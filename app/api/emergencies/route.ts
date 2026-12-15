// [긴급 직접 등록] / 상세의 [긴급으로 올리기] (lib/api.ts registerEmergency)
import { errorResponse } from "@/lib/errors.ts";
import { registerEmergency } from "@/lib/server/emergency.ts";
import { bodyOf } from "@/lib/server/sw.ts";

export async function POST(request: Request) {
  try {
    const id = await registerEmergency(await bodyOf(request));
    return Response.json({ ok: true, id });
  } catch (e) {
    return errorResponse(e);
  }
}
