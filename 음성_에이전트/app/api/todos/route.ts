import { findElder } from "@/lib/elders.ts";
import { errorResponse, UserError } from "@/lib/errors.ts";
import { nextVisitTodos } from "@/lib/todos.ts";

// 방문 전 알림: 고른 어르신의 아직 안 끝난 "다음 방문 확인" 일을 돌려줘요 (9단계, 신은혜)
export async function POST(request: Request) {
  try {
    const { elderId } = await request.json().catch(() => ({}));
    const elder = await findElder(elderId);
    if (!elder) throw new UserError("어르신을 찾지 못했어요.", 400);
    return Response.json({ todos: await nextVisitTodos(elder.사례번호) });
  } catch (e) {
    return errorResponse(e);
  }
}
